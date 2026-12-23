import { z } from "zod";

export const categories = [
  "Seerah",
  "Events",
  "People",
  "Empires",
  "Places",
  "Scholarship",
  "Other",
] as const;

export const draftSchema = z.object({
  title: z.string().trim().min(1, "Give the article a title.").max(150),
  category: z.enum(categories),
  summary: z.string().trim().max(400),
  body: z.string().trim().max(60000),
  references: z.string().trim().max(5000),
  notes: z.string().trim().max(3000),
  cover: z
    .string()
    .max(420000)
    .refine(
      (value) =>
        !value ||
        ((value.length - "data:image/jpeg;base64,".length) % 4 === 0 &&
          /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(value)),
      "Choose a smaller cover image.",
    ),
  alt: z.string().trim().max(250),
});

export const publishSchema = draftSchema.superRefine((article, context) => {
  for (const field of ["summary", "body", "references", "alt"] as const) {
    if (field === "alt" && !article.cover) continue;
    if (!article[field])
      context.addIssue({
        code: "custom",
        path: [field],
        message: {
          summary: "Add a short summary.",
          body: "Write the article text.",
          references: "Cite at least one source before publishing.",
          alt: "Describe the cover image.",
        }[field],
      });
  }
});

export type Article = z.infer<typeof draftSchema>;
export const emptyArticle: Article = {
  title: "",
  category: "Seerah",
  summary: "",
  body: "",
  references: "",
  notes: "",
  alt: "",
  cover: "",
};
export type ArticleSummary = Pick<Article, "title" | "category" | "summary"> & {
  slug: string;
  publishedAt: number;
};
export type EditorRow = Pick<Article, "title" | "category"> & {
  slug: string;
  revision: number;
  liveRevision: number | null;
  updatedAt: number;
};
export type EditorDocument = EditorRow & { draft: Article };
export const pageSize = 12;
export const slugSchema = z
  .string()
  .min(1)
  .max(110)
  .regex(/^[a-z0-9-]+$/);

export const editorCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("session") }),
  z.object({
    action: z.literal("login"),
    password: z.string().min(1).max(256),
    setup: z.boolean(),
  }),
  z.object({ action: z.literal("logout") }),
  z.object({
    action: z.literal("list"),
    filter: z.enum(["all", "drafts", "published"]),
    query: z.string().max(100),
    page: z.number().int().nonnegative().max(100000),
  }),
  z.object({ action: z.literal("open"), slug: slugSchema }),
  z.object({
    action: z.literal("save"),
    intent: z.enum(["draft", "publish", "unpublish"]),
    slug: slugSchema,
    revision: z.number().int().nonnegative(),
    draft: draftSchema,
  }),
]);
export type EditorCommand = z.infer<typeof editorCommand>;
export type Access = "setup" | "login" | "active" | "disabled";
export type EditorResponse =
  | { kind: "session"; access: Access }
  | { kind: "list"; rows: EditorRow[]; total: number; published: number; matching: number }
  | { kind: "document"; document: EditorDocument }
  | { kind: "error"; message: string };

export function normalizeSearch(text: string) {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
