import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, FilePenLine, Plus, Search } from "lucide-react";
import { pageSize, type EditorDocument, type EditorResponse } from "@/lib/articles";
import { requestEditor } from "@/lib/editor-client";
import manuscript from "@/assets/manuscript.jpg";

type Filter = "all" | "drafts" | "published";
type ArticleListProps = {
  onOpen: (document: EditorDocument | "new") => void;
  onExpired: () => void;
};

export function ArticleList({ onOpen, onExpired }: ArticleListProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Extract<EditorResponse, { kind: "list" }>>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setError("");
    const timer = setTimeout(
      async () => {
        const result = await requestEditor({ action: "list", filter, query, page });
        if (!active) return;
        if (result.kind === "list") setData(result);
        if (result.kind === "session") onExpired();
        if (result.kind === "error") setError(result.message);
      },
      query ? 220 : 0,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filter, query, page, reload, onExpired]);

  async function openArticle(slug: string) {
    setBusy(true);
    const result = await requestEditor({ action: "open", slug });
    setBusy(false);
    if (result.kind === "document") onOpen(result.document);
    if (result.kind === "session") onExpired();
    if (result.kind === "error") setError(result.message);
  }

  const tabs = [
    { key: "all", label: "All articles", count: data?.total },
    { key: "drafts", label: "Drafts", count: data ? data.total - data.published : undefined },
    { key: "published", label: "Published", count: data?.published },
  ] as const;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-primary">
            Editor dashboard
          </p>
          <h1 className="mt-2 text-4xl font-bold sm:text-5xl">Articles</h1>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => onOpen("new")}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-soft hover:opacity-90"
        >
          <Plus size={18} /> New article
        </button>
      </div>
      <div className="my-7 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1 rounded-2xl border bg-card p-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={filter === tab.key}
              onClick={() => {
                setFilter(tab.key);
                setPage(0);
              }}
              className="rounded-xl px-2 py-2 text-xs font-medium text-muted-foreground aria-pressed:bg-accent aria-pressed:text-foreground sm:px-4 sm:text-sm"
            >
              {tab.label} <span className="ml-1 tabular-nums">{tab.count}</span>
            </button>
          ))}
        </div>
        <label className="flex w-full items-center gap-2 rounded-xl border bg-card px-4 py-2.5 focus-within:ring-2 focus-within:ring-primary sm:w-72">
          <Search size={17} className="text-muted-foreground" />
          <input
            aria-label="Search articles by title"
            type="search"
            placeholder="Search by title"
            value={query}
            maxLength={100}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="mb-4 rounded-xl border p-4">
          {error}{" "}
          <button className="underline" onClick={() => setReload((value) => value + 1)}>
            Retry
          </button>
        </p>
      )}
      {!data && !error && <p role="status">Loading articles…</p>}
      {data && data.total === 0 && (
        <section className="grid overflow-hidden rounded-3xl border bg-card shadow-soft md:grid-cols-[1.2fr_.8fr]">
          <div className="flex flex-col items-start justify-center px-7 py-12 sm:p-14">
            <FilePenLine size={30} className="text-primary" />
            <h2 className="mt-5 text-3xl font-bold">Start your first article</h2>
            <p className="mt-3 max-w-sm leading-7 text-muted-foreground">
              Save a draft as you write. Add your sources and check the reader preview before
              publishing.
            </p>
            <button
              className="mt-6 font-semibold text-primary underline underline-offset-4"
              onClick={() => onOpen("new")}
            >
              Open editor
            </button>
          </div>
          <div className="relative min-h-48">
            <img
              src={manuscript}
              alt=""
              className="absolute inset-0 h-full w-full object-cover object-[center_68%]"
            />
          </div>
        </section>
      )}
      {data && data.total > 0 && (
        <div className="overflow-hidden rounded-2xl border bg-card shadow-soft">
          {data.rows.length === 0 && (
            <p className="p-10 text-center text-muted-foreground">No matching articles.</p>
          )}
          <ul className="divide-y">
            {data.rows.map((row) => (
              <li key={row.slug}>
                <button
                  disabled={busy}
                  onClick={() => openArticle(row.slug)}
                  className="flex w-full flex-wrap items-center gap-3 p-5 text-left hover:bg-accent/50 sm:flex-nowrap sm:gap-6 sm:p-6"
                >
                  <div className="min-w-0 flex-1 basis-full sm:basis-0">
                    <p className="text-xs font-medium text-muted-foreground">{row.category}</p>
                    <p className="mt-1 font-display text-xl font-bold [overflow-wrap:anywhere]">
                      {row.title}
                    </p>
                  </div>
                  <span
                    className={
                      row.liveRevision === null
                        ? "rounded-full bg-accent px-3 py-1 text-xs font-semibold"
                        : "rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900"
                    }
                  >
                    {row.liveRevision === null
                      ? "Draft"
                      : row.liveRevision === row.revision
                        ? "Published"
                        : "Published · Draft changes"}
                  </span>
                  <time
                    className="text-xs text-muted-foreground"
                    dateTime={new Date(row.updatedAt).toISOString()}
                  >
                    {new Date(row.updatedAt).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </time>
                  <ChevronRight size={18} className="ml-auto text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
          {(data.matching > pageSize || page > 0) && (
            <div className="flex items-center justify-end gap-3 border-t p-4">
              <button
                aria-label="Previous page"
                className="rounded-lg border p-2 disabled:opacity-40"
                disabled={!page}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft size={18} />
              </button>
              <span>Page {page + 1}</span>
              <button
                aria-label="Next page"
                className="rounded-lg border p-2 disabled:opacity-40"
                disabled={(page + 1) * pageSize >= data.matching}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
