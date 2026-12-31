"use client";

import type { Item } from "@/lib/types";

interface Props {
  text: string;
  items: Item[];
  activeId?: string | null;
}

export default function SourceText({ text, items, activeId }: Props) {
  const spans = items
    .filter((i) => i.span)
    .map((i) => ({ start: i.span!.start, end: i.span!.end, state: i.state, id: i.id }))
    .sort((a, b) => a.start - b.start);

  const merged: { start: number; end: number; state: string; ids: string[] }[] = [];
  for (const s of spans) {
    const last = merged[merged.length - 1];
    if (last && s.start <= last.end) {
      last.end = Math.max(last.end, s.end);
      last.ids.push(s.id);
      if (s.state === "confirmed") last.state = "confirmed";
    } else {
      merged.push({ start: s.start, end: s.end, state: s.state, ids: [s.id] });
    }
  }

  const parts: React.ReactNode[] = [];
  let cursor = 0;
  merged.forEach((m, idx) => {
    if (m.start > cursor) parts.push(<span key={`t${idx}`}>{text.slice(cursor, m.start)}</span>);
    const cls = m.state === "confirmed" ? "c" : "u";
    const active = activeId && m.ids.includes(activeId);
    parts.push(
      <mark key={`m${idx}`} className={cls} id={`src-${m.start}`} style={active ? { outline: "2px solid currentColor" } : undefined}>
        {text.slice(m.start, m.end)}
      </mark>,
    );
    cursor = m.end;
  });
  if (cursor < text.length) parts.push(<span key="tail">{text.slice(cursor)}</span>);

  return <div className="source">{parts}</div>;
}
