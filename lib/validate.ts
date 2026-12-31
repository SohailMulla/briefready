import type { Span } from "./types.ts";

/**
 * Normalise text for quote matching while keeping a map from every normalised
 * character back to its offset in the original string. The original text is
 * never altered: it is what the user sees and what gets highlighted.
 */
export function normalise(text: string): { norm: string; map: number[] } {
  let norm = "";
  const map: number[] = [];
  const chars = Array.from(text);
  let offset = 0;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const width = ch.length;
    const folded = ch
      .normalize("NFKC")
      .replace(/[\u2018\u2019\u201B\u2032]/g, "'")
      .replace(/[\u201C\u201D\u2033]/g, '"')
      .replace(/[\u2013\u2014\u2212]/g, "-")
      .replace(/\u00A0/g, " ")
      .toLowerCase();
    for (let k = 0; k < folded.length; k++) {
      const c = folded[k];
      if (/\s/.test(c)) {
        // collapse runs of whitespace to a single space
        if (norm.endsWith(" ")) {
          offset += width;
          continue;
        }
        norm += " ";
        map.push(offset);
      } else {
        norm += c;
        map.push(offset);
      }
    }
    offset += width;
  }
  // trim leading/trailing spaces in the normalised copy
  let start = 0;
  while (start < norm.length && norm[start] === " ") start++;
  let end = norm.length;
  while (end > start && norm[end - 1] === " ") end--;
  return { norm: norm.slice(start, end), map: map.slice(start, end) };
}

function repair(quote: string): string {
  return quote
    .replace(/^[\s"'“”‘’]+/, "")
    .replace(/[\s"'“”‘’]+$/, "")
    .replace(/^(\.\.\.|…)\s*/, "")
    .replace(/\s*(\.\.\.|…)$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Find the quote in the request as a contiguous run of characters.
 * Returns the span in the ORIGINAL text, or null when the quote is not there.
 */
export function locateQuote(text: string, quote: string): Span | null {
  if (!quote || quote.trim().length < 2) return null;
  const { norm, map } = normalise(text);
  const candidates = [quote, repair(quote)];
  for (const candidate of candidates) {
    const needle = normalise(candidate).norm;
    if (needle.length < 2) continue;
    const at = norm.indexOf(needle);
    if (at === -1) continue;
    const start = map[at];
    const end = map[at + needle.length - 1] + 1;
    return { start, end };
  }
  return null;
}

export function quotedText(text: string, span: Span): string {
  return text.slice(span.start, span.end);
}
