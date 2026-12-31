import { z } from "zod";

export const ReviewRequest = z.object({
  text: z.string().min(1, "paste a request first").max(8000, "keep it under 8000 characters"),
});

export const ModelItemSchema = z.object({
  field: z.enum([
    "pages", "features", "integrations", "content", "deadline", "definition_of_done",
    "revisions", "payment", "hosting_domain", "budget", "audience", "other",
  ]),
  state: z.enum(["confirmed", "unclear"]),
  label: z.string().min(1).max(160),
  quote: z.string().min(2).max(600),
  decision: z.string().max(240).optional(),
});

export const ModelResponseSchema = z.object({ items: z.array(ModelItemSchema).max(20) });

export type ReviewRequestType = z.infer<typeof ReviewRequest>;
