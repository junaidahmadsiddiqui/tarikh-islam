import { createFileRoute } from "@tanstack/react-router";
import { publishedCover } from "@/lib/article-store.server";
import { slugSchema } from "@/lib/articles";

export const Route = createFileRoute("/api/covers/$slug")({
  server: {
    handlers: {
      GET: ({ params, request }) =>
        slugSchema.safeParse(params.slug).success
          ? publishedCover(params.slug, request)
          : new Response(null, { status: 404 }),
    },
  },
});
