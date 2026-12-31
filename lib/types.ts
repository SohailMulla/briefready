export type FieldKey =
  | "pages"
  | "features"
  | "integrations"
  | "content"
  | "deadline"
  | "definition_of_done"
  | "revisions"
  | "payment"
  | "hosting_domain"
  | "budget"
  | "audience"
  | "other";

export type ItemState = "confirmed" | "unclear" | "missing" | "builder";

export interface Span {
  start: number;
  end: number;
}

export interface Item {
  id: string;
  field: FieldKey;
  state: ItemState;
  label: string;
  quote?: string;
  span?: Span;
  decision?: string;
  questionId?: string;
  source: "rules" | "model" | "user";
}

export interface Gap {
  field: FieldKey;
  label: string;
  state: "answered" | "unclear" | "open";
  itemId?: string;
}

export interface VagueTerm {
  term: string;
  quote: string;
  span: Span;
  decision: string;
  question: string;
  field: FieldKey;
}

export interface Conflict {
  kind: "deadline_vs_scope" | "content_after_launch" | "contradiction";
  aItemId: string;
  bItemId: string;
  explanation: string;
}

export interface Question {
  id: string;
  text: string;
  priority: number;
  unblocks: FieldKey[];
  sourceItemIds: string[];
}

export interface RemovedItem {
  label: string;
  reason: "quote_not_found" | "schema_invalid" | "duplicate" | "empty" | "polarity_conflict" | "label_not_in_quote";
  quote?: string;
}

export interface ReviewMeta {
  mode: "local" | "hybrid";
  model?: string;
  durationMs: number;
  counts: { confirmed: number; unclear: number; missing: number; removed: number };
  modelError?: string;
  repairAttempted: boolean;
}

export interface Review {
  requestText: string;
  items: Item[];
  gaps: Gap[];
  vagueTerms: VagueTerm[];
  conflicts: Conflict[];
  questions: Question[];
  removed: RemovedItem[];
  meta: ReviewMeta;
}

export interface ModelItem {
  field: FieldKey;
  state: "confirmed" | "unclear";
  label: string;
  quote: string;
  decision?: string;
}
