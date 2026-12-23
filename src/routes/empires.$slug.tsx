import { createFileRoute } from "@tanstack/react-router";
import { CategoryDetail, CategoryNotFound } from "@/components/site/CategoryPage";
import { categoryEntryHead, loadCategoryEntry } from "@/lib/category-route";

export const Route = createFileRoute("/empires/$slug")({
  loader: ({ params }) => loadCategoryEntry("empires", params.slug),
  head: ({ loaderData }) => categoryEntryHead(loaderData, "article"),
  component: RouteComponent,
  notFoundComponent: () => <CategoryNotFound id="empires" />,
});

function RouteComponent() {
  const entry = Route.useLoaderData();
  return <CategoryDetail id="empires" entry={entry} />;
}
