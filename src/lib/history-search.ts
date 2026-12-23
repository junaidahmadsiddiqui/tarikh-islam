import { CATEGORIES, type Category } from "@/content/people";
import { TOPICS, type Topic } from "@/content/topics";
import { normalizeSearch } from "./articles";

export const SEARCH_QUERY_LIMIT = 100;

type SearchLink =
  { to: Topic["path"] } | { to: `${Category["path"]}/$slug`; params: { slug: string } };

type SearchEntry = {
  link: SearchLink;
  title: string;
  description: string;
  label: string;
  text: string;
};

const nonHistoricalTopics = new Set([
  "assistant",
  "contact",
  "privacy",
  "quiz",
  "search",
  "terms",
  "videos",
]);

const entries: SearchEntry[] = [
  ...Object.values(TOPICS)
    .filter((topic) => !nonHistoricalTopics.has(topic.id))
    .map((topic): SearchEntry => ({
      link: { to: topic.path },
      title: topic.heroTitle,
      description: topic.description,
      label: "Article",
      text: topic.sections
        .map((section) => [section.heading, section.body, ...(section.bullets ?? [])].join(" "))
        .join(" "),
    })),
  ...Object.values(CATEGORIES).flatMap((category) =>
    category.entries.map((entry): SearchEntry => ({
      link: { to: `${category.path}/$slug`, params: { slug: entry.slug } },
      title: entry.name,
      description: entry.summary,
      label: category.navLabel,
      text: [
        entry.subtitle,
        entry.era,
        ...entry.sections.map((section) => `${section.heading} ${section.body}`),
      ].join(" "),
    })),
  ),
];

const searchIndex = entries.map(({ text, ...result }) => ({
  result,
  title: normalizeSearch(result.title),
  text: normalizeSearch(`${result.title} ${result.description} ${text}`),
}));

export function searchHistory(query: string) {
  const phrase = normalizeSearch(query);
  if (!phrase) return [];

  const words = phrase.split(" ");
  return searchIndex
    .filter((entry) => words.every((word) => entry.text.includes(word)))
    .sort((a, b) => Number(b.title.includes(phrase)) - Number(a.title.includes(phrase)))
    .slice(0, 30)
    .map((entry) => entry.result);
}
