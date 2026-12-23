import { createFileRoute, Link } from "@tanstack/react-router";
import { listArticles } from "@/lib/public-articles";
import { pageSize } from "@/lib/articles";
import { TopicPage } from "@/components/site/TopicPage";
import { TOPICS } from "@/content/topics";

const t = TOPICS.library;
export const Route = createFileRoute("/library")({
  validateSearch: ({ page, q }: Record<string, unknown>): { page?: number; q?: string } => ({
    page:
      typeof page === "number" && Number.isInteger(page) && page > 0 && page <= 100000
        ? page
        : undefined,
    q:
      typeof q === "string" || typeof q === "number" || typeof q === "boolean"
        ? String(q).slice(0, 100).trim()
        : undefined,
  }),
  loaderDeps: ({ search }) => ({ query: search.q ?? "", page: search.page ?? 0 }),
  loader: ({ deps }) => listArticles({ data: deps }),
  head: () => ({
    meta: [
      { title: t.title },
      { name: "description", content: t.description },
      { property: "og:title", content: t.title },
      { property: "og:description", content: t.description },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Library,
});

function Library() {
  const articles = Route.useLoaderData();
  const { page = 0, q } = Route.useSearch();
  return (
    <TopicPage id="library">
      {(articles.length > 0 || page > 0 || q) && (
        <section aria-label="Library articles" className="mb-12">
          <h2 className="mb-6 text-3xl font-bold">
            {q ? `Articles matching “${q}”` : "Latest articles"}
          </h2>
          {!articles.length && <p>No articles found.</p>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {articles.slice(0, pageSize).map((article) => (
              <Link
                key={article.slug}
                to="/articles/$slug"
                params={{ slug: article.slug }}
                className="min-w-0 rounded-2xl border bg-card p-6 shadow-soft transition-colors hover:border-gold [overflow-wrap:anywhere]"
              >
                <span className="text-xs font-semibold uppercase tracking-widest text-primary">
                  {article.category}
                </span>
                <h3 className="my-2 text-2xl font-bold">{article.title}</h3>
                <p className="text-sm leading-6 text-muted-foreground">{article.summary}</p>
              </Link>
            ))}
          </div>
          <div className="mt-5 flex gap-5 text-primary underline">
            {page > 0 && (
              <Link to="/library" search={{ q, page: page > 1 ? page - 1 : undefined }}>
                Previous page
              </Link>
            )}
            {articles.length > pageSize && (
              <Link to="/library" search={{ q, page: page + 1 }}>
                Next page
              </Link>
            )}
            {q && (
              <Link to="/library" search={{}}>
                All articles
              </Link>
            )}
          </div>
        </section>
      )}
    </TopicPage>
  );
}
