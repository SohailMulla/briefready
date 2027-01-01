"use client";

import { useEffect, useMemo, useState } from "react";
import type { Item, Review } from "@/lib/types";
import { SAMPLE, briefMarkdown, questionsMessage, plainSummary } from "@/lib/copy";
import SourceText from "@/components/SourceText";
import ReviewPanel from "@/components/ReviewPanel";
import GapChecklist from "@/components/GapChecklist";
import BriefEditor from "@/components/BriefEditor";
import QuestionList from "@/components/QuestionList";
import AssumptionLedger from "@/components/AssumptionLedger";
import ReplyCheck from "@/components/ReplyCheck";
import { mask } from "@/lib/redact";

export default function Home() {
  const [text, setText] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [redact, setRedact] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const apply = (hash: string): boolean => {
      if (!hash.startsWith("#b=")) return false;
      try {
        const payload = JSON.parse(decodeURIComponent(atob(hash.slice(3))));
        if (payload?.review) {
          setReview(payload.review as Review);
          setText(payload.review.requestText ?? "");
          setFields(payload.fields ?? {});
          return true;
        }
        if (typeof payload?.t === "string") {
          setText(payload.t);
          setFields(payload.f ?? {});
          void run(payload.t);
          return true;
        }
        return false;
      } catch (err) {
        console.error("share link could not be read", err);
        setError("That share link could not be read. Paste the request again, or ask for a new link.");
        return true;
      }
    };

    // The router can settle the hash a moment after hydration, so retry briefly
    // instead of reading window.location.hash once and giving up.
    try {
      const saved = sessionStorage.getItem("briefready:review");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.review) {
          setReview(parsed.review as Review);
          setText(parsed.review.requestText ?? "");
          setFields(parsed.fields ?? {});
        }
      }
    } catch {
      // a corrupt save is not worth an error message; the paste box is still there
    }

    const attempt = (n: number) => {
      if (cancelled) return;
      if (apply(window.location.hash)) return;
      if (n < 80) setTimeout(() => attempt(n + 1), 125);
    };
    attempt(0);

    const onHash = () => attempt(0);
    window.addEventListener("hashchange", onHash);
    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", onHash);
    };
  }, []);

  useEffect(() => {
    try {
      if (review) sessionStorage.setItem("briefready:review", JSON.stringify({ review, fields }));
      else sessionStorage.removeItem("briefready:review");
    } catch {
      // storage can be full or blocked; the screen still works without it
    }
  }, [review, fields]);

  const message = useMemo(() => (review ? questionsMessage(review) : ""), [review]);
  const markdown = useMemo(() => (review ? briefMarkdown(review, fields) : ""), [review, fields]);



  async function run(input?: string) {
    const source = input ?? text;
    if (!source.trim()) {
      setError("Paste a project request first.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const outbound = redact ? mask(source) : source;
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: outbound }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data?.error === "string" ? data.error : "That request could not be read.");
        setReview(null);
      } else {
        setReview(data as Review);
        setFields({});
        setActive(null);
      }
    } catch {
      setError("The review service did not answer. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  function select(item: Item) {
    if (!item.span) return;
    setActive(item.id);
    const el = document.getElementById(`src-${item.span.start}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function share() {
    if (!review) return;
    const payload = btoa(encodeURIComponent(JSON.stringify({ t: review.requestText, f: fields })));
    const url = `${window.location.origin}/#b=${payload}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied("share");
      setTimeout(() => setCopied(null), 1800);
    } catch {
      setCopied(null);
    }
  }

  async function copy(which: "brief" | "message") {
    try {
      await navigator.clipboard.writeText(which === "brief" ? markdown : message);
      setCopied(which);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      setCopied(null);
    }
  }

  function reset() {
    setReview(null);
    setText("");
    setFields({});
    setError(null);
    // Drop the shared fragment too, or a refresh brings the previous client's review back.
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
    try {
      sessionStorage.removeItem("briefready:review");
    } catch {
      // nothing to clear
    }
  }

  return (
    <main className="wrap">
      <header className="masthead">
        <div>
          <div className="brand">BriefReady</div>
          <div className="tagline">A brief that refuses to guess.</div>
        </div>
        <div className="small muted">Built for BuildWithBold India 2026 · Round 2</div>
      </header>

      {!review && (
        <div className="card">
          <h1>Paste the request. Get the brief.</h1>
          <p className="muted">
            Every line comes back as either a quote from the client, a word that needs a decision, or a gap with a
            question attached. If it cannot be quoted, the tool does not claim it.
          </p>
          <textarea
            aria-label="Paste the client's message exactly as it arrived, WhatsApp formatting and all."
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste the client's message exactly as it arrived, WhatsApp formatting and all."
            maxLength={8000}
          />
          <div className="row spread" style={{ marginTop: 12 }}>
            <div className="row">
              <button className="primary" onClick={() => run()} disabled={loading}>
                {loading ? "Reading the request…" : "Review the request"}
              </button>
              <button onClick={() => setText(SAMPLE)}>Use the sample request</button>
              <label className="small muted" style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <input type="checkbox" checked={redact} onChange={(e) => setRedact(e.target.checked)} />
                Mask emails and phone numbers before review
              </label>
            </div>
            <div className="small muted">{text.length}/8000</div>
          </div>
          {error && (
            <div className="banner err" role="alert" aria-live="assertive" style={{ marginTop: 14 }}>
              {error}
            </div>
          )}
          <p className="small muted" style={{ marginTop: 14, marginBottom: 0 }}>
            Nothing is stored on a server. No account, no database, no analytics on what you paste.
          </p>
        </div>
      )}

      {review && (
        <>
          <h1 style={{ marginBottom: 14 }}>The brief for this request</h1>
          <div className="row spread no-print" style={{ marginBottom: 16 }}>
            <div className="row">
              <span aria-live="polite" className={`pill ${review.meta.mode === "hybrid" ? "confirmed" : "unclear"}`}>
                {review.meta.mode === "hybrid" ? "full review" : "local review"}
              </span>
              <span className="small muted">
                {plainSummary(review)} · {review.meta.durationMs}ms
                {review.meta.model ? ` · ${review.meta.model}` : " · rules only, no model call"}
              </span>
            </div>
            <div className="row">
              <button className="small" onClick={() => copy("brief")}>
                {copied === "brief" ? "Copied" : "Copy brief"}
              </button>
              <button className="small" onClick={() => copy("message")}>
                {copied === "message" ? "Copied" : "Copy message"}
              </button>
              <button className="small" onClick={share}>
                {copied === "share" ? "Link copied" : "Copy share link"}
              </button>
              <button className="small" onClick={() => window.print()}>
                Print
              </button>
              <button className="small" onClick={reset}>
                New request
              </button>
            </div>
          </div>

          {review.meta.mode === "local" && (
            <div className="banner">
              Local review: the model is not configured, so this is the rules engine alone. The three states, the
              quotes and the questions are all computed without it; the model only adds paraphrase coverage.
              {review.meta.modelError ? ` (${review.meta.modelError})` : ""}
            </div>
          )}

          <div className="grid">
            <div>
              <section style={{ marginBottom: 22 }}>
                <h2>The request, as it arrived</h2>
                <div className="card">
                  <SourceText text={review.requestText} items={review.items} activeId={active} />
                </div>
              </section>
              <ReviewPanel items={review.items} vague={review.vagueTerms} onSelect={select} />
              <GapChecklist gaps={review.gaps} fields={fields} />
            </div>

            <div>
              <BriefEditor gaps={review.gaps} fields={fields} onChange={(f, v) => setFields((prev) => ({ ...prev, [f]: v }))} />
              <QuestionList questions={review.questions} message={message} />
              <AssumptionLedger review={review} fields={fields} />
            </div>
          </div>

          <ReplyCheck review={review} redact={redact} />

          <details className="no-print" style={{ marginTop: 26 }}>
            <summary className="small muted">Preview the brief as markdown</summary>
            <pre className="out">{markdown}</pre>
          </details>
        </>
      )}

      <footer>
        BriefReady does not send anything to a client. It drafts, you edit, you send. Built inside the BuildWithBold
        Round 2 window; see the repository for the architecture and the disclosures.{" "}
        <a href="/eval">Evaluation numbers</a>.
      </footer>
    </main>
  );
}
