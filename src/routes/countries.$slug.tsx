import { createFileRoute } from "@tanstack/react-router";
import { CategoryDetail, CategoryNotFound } from "@/components/site/CategoryPage";
import { categoryEntryHead, loadCategoryEntry } from "@/lib/category-route";

export const Route = createFileRoute("/countries/$slug")({
  loader: ({ params }) => loadCategoryEntry("countries", params.slug),
  head: ({ loaderData }) => categoryEntryHead(loaderData, "article"),
  component: RouteComponent,
  notFoundComponent: () => <CategoryNotFound id="countries" />,
});

function RouteComponent() {
  const entry = Route.useLoaderData();
  return <CategoryDetail id="countries" entry={entry} />;
}
