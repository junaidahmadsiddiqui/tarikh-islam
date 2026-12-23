import { createFileRoute, Link } from "@tanstack/react-router";
import { PageLayout } from "@/components/site/PageLayout";
import { TOPICS } from "@/content/topics";
import { SEARCH_QUERY_LIMIT, searchHistory } from "@/lib/history-search";
import { listArticles } from "@/lib/public-articles";
import { pageSize } from "@/lib/articles";

const t = TOPICS.search;
export const Route = createFileRoute("/search")({
  validateSearch: ({ q }: Record<string, unknown>): { q?: string } => ({
    q:
      typeof q === "string" || typeof q === "number" || typeof q === "boolean"
        ? String(q).slice(0, SEARCH_QUERY_LIMIT).trim()
        : undefined,
  }),
  loaderDeps: ({ search }) => ({ q: search.q }),
  loader: async ({ deps }) => (deps.q ? listArticles({ data: { query: deps.q, page: 0 } }) : []),
  head: () => ({
    meta: [
      { title: t.title },
      { name: "description", content: t.description },
      { property: "og:title", content: t.title },
      { property: "og:description", content: t.description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q = "" } = Route.useSearch();
  const articles = Route.useLoaderData();
  const results = [
    ...articles.slice(0, pageSize).map((article) => ({
      link: { to: "/articles/$slug" as const, params: { slug: article.slug } },
      title: article.title,
      description: article.summary,
      label: article.category,
    })),
    ...searchHistory(q),
  ];

  return (
    <PageLayout
      crumbs={[{ label: t.breadcrumb }]}
      eyebrow={t.eyebrow}
      title={t.heroTitle}
      subtitle={t.heroSubtitle}
    >
      <form action="/search" method="get" role="search" className="flex max-w-2xl gap-2">
        <label htmlFor="history-query" className="sr-only">
          Search Islamic history
        </label>
        <input
          key={q}
          id="history-query"
          type="search"
          name="q"
          defaultValue={q}
          maxLength={SEARCH_QUERY_LIMIT}
          className="min-w-0 flex-1 rounded-full border border-border bg-card px-4 py-2 text-foreground focus-visible:outline-2 focus-visible:outline-gold"
          placeholder="Try Hijrah or Ibn Sina"
        />
        <button
          type="submit"
          className="rounded-full bg-emerald-gradient px-5 py-2 font-semibold text-primary-foreground"
        >
          Search
        </button>
      </form>

      <p className="mt-6 text-muted-foreground" role="status">
        {!q
          ? "Enter a name, place, or event to search."
          : results.length === 0
            ? `No results for “${q}”. Try another name, place, or event.`
            : `Showing ${results.length} ${results.length === 1 ? "result" : "results"} for “${q}”.`}
      </p>

      {articles.length > pageSize && (
        <Link className="text-primary underline" to="/library" search={{ q }}>
          See all matching library articles
        </Link>
      )}
      <ul className="mt-4 grid max-w-3xl gap-3">
        {results.map((result) => (
          <li
            key={
              "params" in result.link
                ? `${result.link.to}:${result.link.params.slug}`
                : result.link.to
            }
          >
            <Link
              {...result.link}
              className="block rounded-2xl border border-border bg-card p-5 hover:border-gold focus-visible:outline-2 focus-visible:outline-gold"
            >
              <span className="text-xs font-semibold text-gold">{result.label}</span>
              <h2 className="text-xl font-semibold text-foreground">{result.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{result.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </PageLayout>
  );
}
