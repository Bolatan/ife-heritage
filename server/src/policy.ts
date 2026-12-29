import { z } from "zod";
export const roles = [
  "super-admin",
  "content-admin",
  "historian",
  "cultural-reviewer",
  "biographical-researcher",
  "contributor",
] as const;
export const editors = [
  "super-admin",
  "content-admin",
  "historian",
  "cultural-reviewer",
  "biographical-researcher",
];
export const reviewers = ["super-admin", "cultural-reviewer"];
const https = z.url().refine((v) => v.startsWith("https://"), "HTTPS required");
export const recordSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,100}$/),
  kind: z.enum([
    "history",
    "quarter",
    "person",
    "settlement",
    "compound",
    "culture",
    "landmark",
    "museum",
    "oral",
    "library",
    "notification",
  ]),
  title: z.string().trim().min(1).max(250),
  titleYo: z.string().max(250).default(""),
  body: z.string().trim().min(10).max(30000),
  bodyYo: z.string().max(30000).default(""),
  sources: z
    .array(z.object({ label: z.string().min(1).max(300), url: https }))
    .max(30)
    .default([]),
  verification: z
    .enum([
      "sourced",
      "oral-tradition",
      "disputed",
      "needs-review",
      "unverified",
    ])
    .default("unverified"),
  quarter: z
    .enum(["", "Iremo", "Moore", "Ilode", "Ilare", "Okerewe", "Iraye"])
    .default(""),
  life: z.enum(["living", "deceased", "unknown"]).default("unknown"),
  profession: z.string().max(100).default(""),
  period: z.string().max(100).default(""),
  stateNote: z.string().max(1000).optional(),
  royal: z.boolean().optional(),
  diaspora: z.boolean().optional(),
  media: z
    .array(
      z.object({
        id: z.string().regex(/^[a-f0-9]{24}$/),
        mime: z.string(),
        caption: z.string().max(500),
        rights: z.string().min(5).max(1000),
      }),
    )
    .max(30)
    .default([]),
  eventDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});
export function publishable(record: {
  sources: unknown[];
  verification: string;
}) {
  return (
    record.sources.length > 0 &&
    ["sourced", "oral-tradition", "disputed"].includes(record.verification)
  );
}
