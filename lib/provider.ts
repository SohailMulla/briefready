import type { ModelItem } from "./types.ts";
import { EXTRACTION_SYSTEM_PROMPT } from "./prompts.ts";

export interface Extractor {
  name: string;
  model: string;
  extract(text: string): Promise<ModelItem[]>;
}

export class NoProvider extends Error {
  constructor() {
    super("no model provider configured");
  }
}

const ADAPTION_URL = "https://api.prod.adaptionlabs.ai/api/v1/chat/completions";
const PRIMARY_MODEL = process.env.ADAPTION_MODEL || "gemma-4-26b-a4b-it";
const FALLBACK_MODEL = "qwen4-35b-a3b";
const ADAPTION_MODEL = PRIMARY_MODEL;

function coerce(raw: unknown): ModelItem[] {
  if (!raw || typeof raw !== "object") return [];
  const items = (raw as { items?: unknown }).items;
  if (!Array.isArray(items)) return [];
  const out: ModelItem[] = [];
  for (const it of items) {
    if (!it || typeof it !== "object") continue;
    const o = it as Record<string, unknown>;
    const field = typeof o.field === "string" ? o.field : "other";
    const state = o.state === "unclear" ? "unclear" : o.state === "confirmed" ? "confirmed" : null;
    if (!state) continue;
    const label = typeof o.label === "string" ? o.label : "";
    const quote = typeof o.quote === "string" ? o.quote : "";
    if (!quote) continue;
    out.push({
      field: field as ModelItem["field"],
      state,
      label: label || quote.slice(0, 60),
      quote,
      decision: typeof o.decision === "string" ? o.decision : undefined,
    });
  }
  return out.slice(0, 12);
}

async function attempt(text: string, model: string, extraNote?: string): Promise<ModelItem[]> {
  const key = process.env.ADAPTION_API_KEY;
  if (!key) throw new NoProvider();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(ADAPTION_URL, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: 1200,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: EXTRACTION_SYSTEM_PROMPT + (extraNote ? "\n\n" + extraNote : "") },
          { role: "user", content: text.slice(0, 8000) },
        ],
      }),
    });
    if (!res.ok) throw new Error(`provider ${res.status}`);
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== "string") throw new Error("empty completion");
    return coerce(JSON.parse(content));
  } finally {
    clearTimeout(timer);
  }
}

function retryable(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /provider 5\d\d|aborted|empty completion|fetch failed|network/i.test(message);
}

/**
 * The provider is a third party. A transient 502 from it must not turn the
 * review into a worse product: one retry, then a second model, then local mode.
 */
async function callAdaption(text: string, extraNote?: string): Promise<ModelItem[]> {
  let lastError: unknown = new Error("provider unavailable");
  for (const model of [PRIMARY_MODEL, FALLBACK_MODEL]) {
    for (let tries = 0; tries < 2; tries++) {
      try {
        return await attempt(text, model, extraNote);
      } catch (error) {
        lastError = error;
        if (error instanceof NoProvider) throw error;
        if (!retryable(error)) break;
      }
    }
  }
  throw lastError;
}

export function getProvider(): Extractor | null {
  if (!process.env.ADAPTION_API_KEY) return null;
  return { name: "adaption", model: ADAPTION_MODEL, extract: (text) => callAdaption(text) };
}

export async function extractWithRepair(text: string, rejected: string[]): Promise<ModelItem[]> {
  const note = rejected.length
    ? `These labels had quotes that were not found in the request: ${rejected.join("; ")}. Remove them or quote them exactly.`
    : undefined;
  return callAdaption(text, note);
}
