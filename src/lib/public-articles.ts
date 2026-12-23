import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { slugSchema } from "./articles";
import { publishedArticle, publishedArticles } from "./article-store.server";

export const readArticle = createServerFn({ method: "GET" })
  .validator(z.string())
  .handler(async ({ data }) =>
    slugSchema.safeParse(data).success ? publishedArticle(data) : null,
  );

export const listArticles = createServerFn({ method: "GET" })
  .validator(z.object({ query: z.string().max(100), page: z.number().int().min(0).max(100000) }))
  .handler(({ data }) => publishedArticles(data.query, data.page));
