import { createFileRoute } from "@tanstack/react-router";
import { CategoryDetail, CategoryNotFound } from "@/components/site/CategoryPage";
import { categoryEntryHead, loadCategoryEntry } from "@/lib/category-route";

export const Route = createFileRoute("/heroes/$slug")({
  loader: ({ params }) => loadCategoryEntry("heroes", params.slug),
  head: ({ loaderData }) => categoryEntryHead(loaderData, "profile"),
  component: RouteComponent,
  notFoundComponent: () => <CategoryNotFound id="heroes" />,
});

function RouteComponent() {
  const entry = Route.useLoaderData();
  return <CategoryDetail id="heroes" entry={entry} />;
}
