import { notFound } from "@tanstack/react-router";
import { CATEGORIES, type Category, type Entry } from "@/content/people";

export function loadCategoryEntry(id: Category["id"], slug: string): Entry {
  const entry = CATEGORIES[id].entries.find((entry) => entry.slug === slug);
  if (!entry) throw notFound();
  return entry;
}

export function categoryEntryHead(entry: Entry | undefined, type: "article" | "profile") {
  if (!entry) return {};

  const title = `${entry.name} — Tarikh-ul-Islam`;
  return {
    meta: [
      { title },
      { name: "description", content: entry.summary },
      { property: "og:title", content: title },
      { property: "og:description", content: entry.summary },
      { property: "og:type", content: type },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
