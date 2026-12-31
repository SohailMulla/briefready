import { NextRequest, NextResponse } from "next/server";
import { ReviewRequest } from "@/lib/schema";
import { buildReview } from "@/lib/pipeline";
import { getProvider, extractWithRepair } from "@/lib/provider";
import { locateQuote } from "@/lib/validate";
import type { ModelItem } from "@/lib/types";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 30;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 500) hits.clear();
  return list.length > MAX_PER_WINDOW;
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many reviews from this connection. The limit is 30 in ten minutes; try again shortly." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Send a JSON body with a text field." }, { status: 400 });
  }

  const parsed = ReviewRequest.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "That request could not be read.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const text = parsed.data.text.trim();
  if (text.length === 0) {
    return NextResponse.json({ error: "paste a request first" }, { status: 400 });
  }
  const provider = getProvider();

  if (!provider) {
    return NextResponse.json(
      buildReview(text, null, { mode: "local", startedAt, repairAttempted: false }),
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  let modelItems: ModelItem[] | null = null;
  let modelError: string | undefined;
  let repairAttempted = false;

  try {
    modelItems = await provider.extract(text);
    const rejected = modelItems.filter((i) => !locateQuote(text, i.quote)).map((i) => i.label);
    if (rejected.length > Math.max(1, Math.floor(modelItems.length / 2))) {
      repairAttempted = true;
      const repaired = await extractWithRepair(text, rejected.slice(0, 6));
      modelItems = repaired;
    }
  } catch (error) {
    modelItems = null;
    modelError = error instanceof Error ? error.message : "model unavailable";
  }

  const review = buildReview(text, modelItems, {
    mode: modelItems ? "hybrid" : "local",
    model: modelItems ? provider.model : undefined,
    startedAt,
    modelError,
    repairAttempted,
  });

  return NextResponse.json(review, { headers: { "Cache-Control": "no-store" } });
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    provider: process.env.ADAPTION_API_KEY ? "configured" : "local-only",
    model: process.env.ADAPTION_MODEL || "gemma-4-26b-a4b-it",
  });
}
