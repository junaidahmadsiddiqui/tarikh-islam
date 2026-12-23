import { createFileRoute } from "@tanstack/react-router";
import { CategoryDetail, CategoryNotFound } from "@/components/site/CategoryPage";
import { categoryEntryHead, loadCategoryEntry } from "@/lib/category-route";

export const Route = createFileRoute("/scientists/$slug")({
  loader: ({ params }) => loadCategoryEntry("scientists", params.slug),
  head: ({ loaderData }) => categoryEntryHead(loaderData, "profile"),
  component: RouteComponent,
  notFoundComponent: () => <CategoryNotFound id="scientists" />,
});

function RouteComponent() {
  const entry = Route.useLoaderData();
  return <CategoryDetail id="scientists" entry={entry} />;
}
