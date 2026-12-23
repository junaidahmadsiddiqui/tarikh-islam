import { createFileRoute, notFound } from "@tanstack/react-router";
import { ArticleBody } from "@/components/site/ArticleBody";
import { PageLayout } from "@/components/site/PageLayout";
import { readArticle } from "@/lib/public-articles";

export const Route = createFileRoute("/articles/$slug")({
  loader: async ({ params }) => {
    const article = await readArticle({ data: params.slug });
    if (!article) throw notFound();
    return article;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const title = loaderData.title + " — Tarikh-ul-Islam";
    return {
      meta: [
        { title },
        { name: "description", content: loaderData.summary },
        { property: "og:title", content: title },
        { property: "og:description", content: loaderData.summary },
        { property: "og:type", content: "article" },
      ],
    };
  },
  component: ArticlePage,
});

function ArticlePage() {
  const article = Route.useLoaderData();
  return (
    <PageLayout
      crumbs={[{ label: "Library", to: "/library" }, { label: "Article" }]}
      eyebrow={article.category}
      title={article.title}
      subtitle={article.summary}
    >
      <ArticleBody article={article} />
    </PageLayout>
  );
}
