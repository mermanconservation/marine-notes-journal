import { z } from "zod";

const httpsUrl = z.string().url().refine((url) => new URL(url).protocol === "https:", "Use an HTTPS address");
export const indexInputSchema = z.object({
  slug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/, "Use lowercase letters, numbers and dashes for the identifier"),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000),
  profile_url: httpsUrl,
  logo_url: z.union([z.literal(""), httpsUrl]),
  status: z.enum(["registered", "indexed"]),
  metric_label: z.string().trim().max(120),
  metric_value: z.number().finite().nonnegative().nullable(),
  metric_source_url: z.union([z.literal(""), httpsUrl]),
  metric_checked_on: z.string().nullable(),
}).superRefine((entry, ctx) => {
  if (entry.metric_value !== null && (!entry.metric_label || !entry.metric_source_url || !entry.metric_checked_on || !/^\d{4}-\d{2}-\d{2}$/.test(entry.metric_checked_on))) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "A metric needs its label, source link and checked date" });
  }
});
export interface IndexInput {
  slug: string;
  name: string;
  description: string;
  profile_url: string;
  logo_url: string;
  status: "registered" | "indexed";
  metric_label: string;
  metric_value: number | null;
  metric_source_url: string;
  metric_checked_on: string | null;
}
export type JournalIndex = IndexInput & { id: string };
export const openAlexIndex: JournalIndex = {
  id: "openalex-fallback", slug: "openalex", name: "OpenAlex",
  description: "Marine Notes Journal is indexed in OpenAlex, a global open catalogue of scholarly publications, researchers and research institutions.",
  profile_url: "https://openalex.org/S7407165104",
  logo_url: "https://raw.githubusercontent.com/ourresearch/openalex-website/master/public/OpenAlex-logo-3.png",
  status: "indexed", metric_label: "", metric_value: null, metric_source_url: "", metric_checked_on: null,
};
export function metricText(entry: IndexInput) {
  return entry.metric_value === null ? "Not yet available" : entry.metric_value.toLocaleString("en-GB");
}
