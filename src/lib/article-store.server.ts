import { getRequest } from "@tanstack/react-start/server";
import {
  draftSchema,
  normalizeSearch,
  pageSize,
  type ArticleSummary,
  type EditorCommand,
  type EditorDocument,
  type EditorResponse,
  type EditorRow,
} from "./articles";

type Param = string | number | null;
type Database = {
  prepare(sql: string): {
    bind(...args: Param[]): {
      all<T>(): Promise<{ results: T[] }>;
      run(): Promise<{ meta: { changes: number } }>;
    };
  };
};
export type EditorEnv = {
  ARTICLES?: Database;
  EDITOR_KEY?: string;
  localAdmin?: { configured(): boolean; verify(password: string, setup: boolean): boolean };
};

export function isLoopback(request: Request) {
  return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(request.url).hostname);
}

export async function editorEnv(request = getRequest()): Promise<EditorEnv> {
  if (import.meta.env.DEV && isLoopback(request)) {
    const { getLocalEditor } = await import("../../scripts/local-editor.mts");
    return getLocalEditor();
  }
  // Nitro attaches each Worker's bindings to the incoming request.
  const runtime = (request as Request & { runtime?: { cloudflare?: { env?: EditorEnv } } }).runtime;
  return runtime?.cloudflare?.env ?? {};
}

export async function rows<T>(db: Database, sql: string, ...params: Param[]) {
  return (
    await db
      .prepare(sql)
      .bind(...params)
      .all<T>()
  ).results;
}

export async function publishedArticle(slug: string) {
  const { ARTICLES: db } = await editorEnv();
  if (!db) return null;
  const [row] = await rows<{ published: string; version: number; hasCover: number }>(
    db,
    "SELECT json_set(published,'$.cover','') AS published, live_revision AS version, length(json_extract(published,'$.cover')) AS hasCover FROM articles WHERE slug = ? AND published IS NOT NULL",
    slug,
  );
  if (!row) return null;
  const article = draftSchema.parse(JSON.parse(row.published));
  if (row.hasCover) article.cover = `/api/covers/${slug}?v=${row.version}`;
  return article;
}

export async function publishedCover(slug: string, request: Request) {
  const { ARTICLES: db } = await editorEnv(request);
  if (!db) return new Response(null, { status: 404 });
  const [row] = await rows<{ cover: string }>(
    db,
    "SELECT json_extract(published,'$.cover') AS cover FROM articles WHERE slug=? AND published IS NOT NULL",
    slug,
  );
  if (!row?.cover) return new Response(null, { status: 404 });
  const bytes = atob(row.cover.slice("data:image/jpeg;base64,".length));
  return new Response(
    Uint8Array.from(bytes, (char) => char.charCodeAt(0)),
    {
      headers: {
        "Content-Type": "image/jpeg",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-cache",
      },
    },
  );
}

export async function publishedArticles(query: string, page: number) {
  const { ARTICLES: db } = await editorEnv();
  const phrase = normalizeSearch(query);
  if (!db || (query && !phrase)) return [];
  const terms = phrase ? [...new Set(phrase.split(" "))] : [];
  const conditions = terms.map(() => " AND instr(search_text, ?) > 0").join("");
  return rows<ArticleSummary>(
    db,
    "SELECT slug, published_at AS publishedAt, json_extract(published,'$.title') AS title, " +
      "json_extract(published,'$.summary') AS summary, json_extract(published,'$.category') AS category " +
      "FROM articles WHERE published_at IS NOT NULL" +
      conditions +
      " ORDER BY published_at DESC, slug LIMIT ? OFFSET ?",
    ...terms,
    pageSize + 1,
    page * pageSize,
  );
}

const editorFields =
  "slug, revision, live_revision AS liveRevision, updated_at AS updatedAt, " +
  "json_extract(draft,'$.title') AS title, json_extract(draft,'$.category') AS category";

type ContentCommand = Extract<EditorCommand, { action: "list" | "open" | "save" }>;

export async function manageArticle(
  db: Database,
  command: ContentCommand,
): Promise<EditorResponse> {
  if (command.action === "list") {
    const filter = {
      all: "",
      drafts: " AND published IS NULL",
      published: " AND published IS NOT NULL",
    }[command.filter];
    const where = " WHERE instr(lower(json_extract(draft,'$.title')), lower(?)) > 0" + filter;
    const [counts] = await rows<{ total: number; published: number; matching: number }>(
      db,
      "SELECT count(*) AS total, count(published_at) AS published, (SELECT count(*) FROM articles" +
        where +
        ") AS matching FROM articles",
      command.query.trim(),
    );
    const list = await rows<EditorRow>(
      db,
      "SELECT " +
        editorFields +
        " FROM articles" +
        where +
        " ORDER BY updated_at DESC, slug LIMIT ? OFFSET ?",
      command.query.trim(),
      pageSize,
      command.page * pageSize,
    );
    return { kind: "list", rows: list, ...counts };
  }
  if (command.action === "save") {
    const { revision, slug, draft, intent } = command;
    const json = JSON.stringify(draft);
    const now = Date.now();
    const publish = intent === "publish";
    const text = publish
      ? normalizeSearch(
          [
            draft.title,
            draft.category,
            draft.summary,
            draft.body,
            draft.references,
            draft.notes,
          ].join(" "),
        )
      : null;
    // Compare and update the revision in one statement, even across multiple tabs.
    const result =
      revision === 0
        ? await db
            .prepare(
              "INSERT OR IGNORE INTO articles (slug, draft, updated_at, revision, published, search_text, published_at, live_revision) VALUES (?, ?, ?, 1, ?, ?, ?, ?)",
            )
            .bind(
              slug,
              json,
              now,
              publish ? json : null,
              text,
              publish ? now : null,
              publish ? 1 : null,
            )
            .run()
        : await db
            .prepare(
              "UPDATE articles SET draft=?, updated_at=?, revision=revision+1" +
                (intent === "draft"
                  ? ""
                  : ", published=?, search_text=?, published_at=?, live_revision=?") +
                " WHERE slug=? AND revision=?",
            )
            .bind(
              json,
              now,
              ...(intent === "draft"
                ? []
                : [
                    publish ? json : null,
                    text,
                    publish ? now : null,
                    publish ? revision + 1 : null,
                  ]),
              slug,
              revision,
            )
            .run();
    if (result.meta.changes !== 1)
      return {
        kind: "error",
        message: "This article has changed. Copy your edits, then reopen the latest version.",
      };
  }
  const [stored] = await rows<EditorRow & { draft: string }>(
    db,
    "SELECT " + editorFields + ", draft FROM articles WHERE slug=?",
    command.slug,
  );
  if (!stored) return { kind: "error", message: "Article not found." };
  const document: EditorDocument = {
    ...stored,
    draft: draftSchema.parse(JSON.parse(stored.draft)),
  };
  return { kind: "document", document };
}
