import { useState } from "react";
import { Link, useBlocker } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Eye, ImagePlus, PenLine, Send, X } from "lucide-react";
import {
  categories,
  draftSchema,
  emptyArticle,
  publishSchema,
  type Article,
  type EditorDocument,
} from "@/lib/articles";
import { prepareCover, requestEditor } from "@/lib/editor-client";
import { ArticleBody } from "@/components/site/ArticleBody";
import { useFeedback } from "@/lib/feedback";

const field =
  "mt-2 block w-full rounded-xl border bg-background p-3 text-base font-normal leading-relaxed focus-visible:outline-2 focus-visible:outline-primary";
const button =
  "inline-flex items-center justify-center gap-2 rounded-full border bg-card px-4 py-2 text-sm font-semibold hover:bg-accent disabled:opacity-50";
const panel = "rounded-2xl border bg-card p-5 shadow-soft sm:p-7";
type EditorProps = { initial: EditorDocument | "new"; onClose: () => void; onExpired: () => void };

export function ArticleEditor({ initial, onClose, onExpired }: EditorProps) {
  const feedback = useFeedback();
  const [saved, setSaved] = useState(initial === "new" ? null : initial);
  const [article, setArticle] = useState<Article>(saved?.draft ?? emptyArticle);
  const [preview, setPreview] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [id] = useState(() => crypto.randomUUID());
  const baseline = saved?.draft ?? emptyArticle;
  const dirty = (Object.keys(article) as (keyof Article)[]).some(
    (key) => article[key] !== baseline[key],
  );
  const live = saved?.liveRevision != null;

  useBlocker({
    shouldBlockFn: () => busy || (dirty && !window.confirm("Leave without saving your edits?")),
    enableBeforeUnload: busy || dirty,
  });

  function change(values: Partial<Article>) {
    setArticle((current) => ({ ...current, ...values }));
    setStatus("");
    setError("");
  }

  async function save(intent: "draft" | "publish" | "unpublish") {
    if (busy) return;
    const parsed = (intent === "publish" ? publishSchema : draftSchema).safeParse(article);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      setStatus("");
      setPreview(false);
      return;
    }
    if (
      intent === "unpublish" &&
      !window.confirm("Remove this article from the public library and keep your current draft?")
    )
      return;
    if (
      intent === "publish" &&
      !window.confirm(
        live
          ? "Publish your changes to the library?"
          : "Publish this article to the public library?",
      )
    )
      return;
    const prefix = parsed.data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 60)
      .replace(/^-|-$/g, "");
    setBusy(true);
    setError("");
    setStatus("Saving…");
    const response = await requestEditor({
      action: "save",
      intent,
      slug: saved?.slug ?? (prefix || "article") + "-" + id,
      revision: saved?.revision ?? 0,
      draft: parsed.data,
    });
    setBusy(false);
    setStatus("");
    if (response.kind === "session") {
      onExpired();
      return;
    }
    if (response.kind === "error") {
      setError(response.message);
      return;
    }
    if (response.kind === "document") {
      feedback.success();
      setSaved(response.document);
      setArticle(response.document.draft);
      setStatus(
        {
          draft: "Draft saved",
          publish: "Published to the library",
          unpublish: "Unpublished and saved as a draft",
        }[intent],
      );
    }
  }

  async function chooseCover(file: File) {
    setBusy(true);
    setStatus("Preparing image…");
    setError("");
    try {
      change({ cover: await prepareCover(file), alt: "" });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not read the image.");
    } finally {
      setStatus("");
      setBusy(false);
    }
  }

  return (
    <>
      <div className="sticky top-0 z-10 mb-4 flex flex-wrap items-center justify-between gap-3 bg-background py-3">
        <button
          type="button"
          disabled={busy}
          className="inline-flex items-center gap-2 text-sm font-medium hover:underline"
          onClick={() => {
            if (!dirty || window.confirm("Leave without saving your edits?")) onClose();
          }}
        >
          <ArrowLeft size={17} /> All articles
        </button>
        <div className="flex flex-wrap gap-2">
          <button
            className={button}
            disabled={busy}
            onClick={() => {
              setPreview(!preview);
              window.scrollTo({ top: 0, behavior: "instant" });
            }}
          >
            {preview ? (
              <>
                <PenLine size={16} /> Edit
              </>
            ) : (
              <>
                <Eye size={16} /> Preview
              </>
            )}
          </button>
          <button
            className={button}
            data-feedback-skip
            disabled={busy || (!dirty && !!saved)}
            onClick={() => save("draft")}
          >
            Save draft
          </button>
          <button
            data-feedback-skip
            className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            disabled={busy || (live && saved?.liveRevision === saved?.revision && !dirty)}
            onClick={() => save("publish")}
          >
            <Send size={15} /> {live ? "Publish changes" : "Publish"}
          </button>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-4">
        <h1 className="mr-auto text-3xl font-bold">
          {preview ? "Reader preview" : saved ? "Edit article" : "New article"}
        </h1>
        <span className="text-sm text-muted-foreground" role="status">
          {status ||
            (dirty
              ? "Unsaved changes"
              : live && saved.liveRevision === saved.revision
                ? "Published"
                : live
                  ? "Private changes saved"
                  : "Draft")}
        </span>
        {live && (
          <>
            <Link
              to="/articles/$slug"
              params={{ slug: saved.slug }}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-1 text-sm font-medium text-primary underline"
            >
              View live <ArrowUpRight size={14} />
            </Link>
            <button
              disabled={busy}
              className="text-sm text-destructive underline"
              data-feedback-skip
              onClick={() => save("unpublish")}
            >
              Unpublish
            </button>
          </>
        )}
      </div>
      {error && (
        <p role="alert" className="mb-5 rounded-xl border border-red-300 p-4 text-sm">
          {error}
        </p>
      )}
      {preview ? (
        <div className={panel}>
          <div className="mx-auto mb-8 max-w-3xl border-b pb-8 [overflow-wrap:anywhere]">
            <p className="text-xs font-bold uppercase tracking-widest text-primary">
              {article.category}
            </p>
            <h2 dir="auto" className="my-4 text-4xl font-bold">
              {article.title || "Untitled article"}
            </h2>
            <p dir="auto" className="text-lg text-muted-foreground">
              {article.summary}
            </p>
          </div>
          <ArticleBody article={article} />
        </div>
      ) : (
        <fieldset disabled={busy} className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <div className={panel + " min-w-0 space-y-6"}>
            <label className="block text-sm font-semibold">
              Article title
              <input
                type="text"
                dir="auto"
                value={article.title}
                onChange={(event) => change({ title: event.target.value })}
                placeholder="Give your article a title"
                maxLength={150}
                required
                className="mt-2 w-full border-b bg-transparent py-3 font-display text-3xl font-bold outline-none focus:border-primary"
              />
            </label>
            <label className="block text-sm font-semibold">
              Summary
              <textarea
                rows={3}
                dir="auto"
                className={field}
                value={article.summary}
                onChange={(event) => change({ summary: event.target.value })}
                placeholder="Introduce the topic in a few sentences"
                maxLength={400}
              />
            </label>
            <label className="block text-sm font-semibold">
              Article text
              <textarea
                rows={16}
                dir="auto"
                className={field}
                value={article.body}
                onChange={(event) => change({ body: event.target.value })}
                placeholder="Write here. Leave a blank line between paragraphs."
                maxLength={60000}
              />
            </label>
          </div>
          <div className="min-w-0 space-y-5">
            <section className={panel + " space-y-5"}>
              <label className="block text-sm font-semibold">
                Category
                <select
                  className={field}
                  value={article.category}
                  onChange={(event) =>
                    change({ category: event.target.value as Article["category"] })
                  }
                >
                  {categories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>
              <div>
                <p className="mb-2 text-sm font-semibold">
                  Cover image <span className="font-normal text-muted-foreground">(optional)</span>
                </p>
                {article.cover && (
                  <div className="relative mb-2">
                    <img
                      className="max-h-52 w-full rounded-xl bg-muted object-contain"
                      src={article.cover}
                      alt={article.alt || "Selected cover"}
                    />
                    <button
                      className="absolute right-2 top-2 rounded-full bg-card p-2"
                      aria-label="Remove cover"
                      onClick={() => change({ cover: "", alt: "" })}
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}
                <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-primary/50 p-4 text-center text-sm font-medium focus-within:ring-2 focus-within:ring-primary">
                  <ImagePlus size={22} className="text-primary" />{" "}
                  {article.cover ? "Replace image" : "Choose image"}
                  <span className="text-xs text-muted-foreground">JPG, PNG or WebP up to 8 MB</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void chooseCover(file);
                    }}
                  />
                </label>
                {article.cover && (
                  <label className="mt-4 block text-sm font-semibold">
                    Image description
                    <input
                      className={field}
                      dir="auto"
                      value={article.alt}
                      maxLength={250}
                      onChange={(event) => change({ alt: event.target.value })}
                    />
                  </label>
                )}
              </div>
            </section>
            <section className={panel + " space-y-5"}>
              <label className="block text-sm font-semibold">
                Sources & references
                <textarea
                  rows={5}
                  className={field}
                  dir="auto"
                  value={article.references}
                  maxLength={5000}
                  onChange={(event) => change({ references: event.target.value })}
                  placeholder="One source per line. Include the edition, page or verse number."
                />
                <span className="font-normal text-muted-foreground">Required to publish.</span>
              </label>
              <label className="block text-sm font-semibold">
                Historical context{" "}
                <span className="font-normal text-muted-foreground">(optional)</span>
                <textarea
                  rows={4}
                  className={field}
                  dir="auto"
                  value={article.notes}
                  maxLength={3000}
                  onChange={(event) => change({ notes: event.target.value })}
                  placeholder="Explain disputed reports or differing interpretations."
                />
              </label>
            </section>
          </div>
        </fieldset>
      )}
    </>
  );
}
