import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, BookOpen, KeyRound, LogOut, PenLine } from "lucide-react";
import manuscript from "@/assets/manuscript.jpg";
import { ArticleList } from "@/components/editor/ArticleList";
import { ArticleEditor } from "@/components/editor/ArticleEditor";
import { FeedbackSettings } from "@/components/site/FeedbackSettings";
import { requestEditor } from "@/lib/editor-client";
import type { Access, EditorDocument } from "@/lib/articles";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Editor dashboard — Tarikh-ul-Islam" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const [access, setAccess] = useState<Access>();
  const [error, setError] = useState("");
  const [document, setDocument] = useState<EditorDocument | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    let current = true;
    requestEditor({ action: "session" }).then((result) => {
      if (!current) return;
      if (result.kind === "session") setAccess(result.access);
      else setError(result.kind === "error" ? result.message : "Could not open dashboard.");
    });
    return () => {
      current = false;
    };
  }, []);

  async function signOut() {
    setBusy(true);
    const result = await requestEditor({ action: "logout" });
    setBusy(false);
    if (result.kind === "session") {
      setDocument(null);
      setAccess(result.access);
      setError("");
    } else setError("Sign out failed. Please try again.");
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-white/15 bg-[#103f35] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-1 px-3 py-4 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/favicon.ico" alt="" width="36" height="36" className="rounded-full" />
            <span className="font-display text-base font-bold leading-tight sm:text-xl">
              Tarikh<span className="text-[#f2ce85]">-ul-Islam</span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-1 text-sm sm:gap-4">
            <FeedbackSettings />
            <Link to="/library" className="inline-flex items-center gap-1.5 hover:underline">
              Library <ArrowUpRight size={15} className="hidden sm:block" />
            </Link>
            {access === "active" && !document && (
              <button
                type="button"
                className="inline-flex min-h-10 min-w-10 items-center justify-center gap-2 hover:underline"
                onClick={signOut}
                disabled={busy}
              >
                <LogOut size={16} />
                <span className="sr-only sm:not-sr-only">Sign out</span>
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
        {error && (
          <div role="alert" className="mb-6 rounded-xl border border-red-300 p-4">
            {error}{" "}
            <button onClick={() => window.location.reload()} className="underline">
              Retry
            </button>
          </div>
        )}
        {!access && (
          <h1 role="status" className="text-2xl">
            {error ? "Editor unavailable" : "Opening dashboard…"}
          </h1>
        )}
        {access && access !== "active" && (
          <SignIn
            access={access}
            onSuccess={() => {
              setAccess("active");
              setError("");
            }}
          />
        )}
        {access === "active" && (
          <div hidden={expired}>
            {document ? (
              <ArticleEditor
                initial={document}
                onClose={() => setDocument(null)}
                onExpired={() => setExpired(true)}
              />
            ) : (
              <ArticleList onOpen={setDocument} onExpired={() => setAccess("login")} />
            )}
          </div>
        )}
        {expired && <SignIn access="login" expired onSuccess={() => setExpired(false)} />}
      </main>
    </div>
  );
}

function SignIn({
  access,
  expired,
  onSuccess,
}: {
  access: Access;
  expired?: boolean;
  onSuccess: () => void;
}) {
  const setup = access === "setup";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <section className="mx-auto mt-3 grid max-w-4xl overflow-hidden rounded-3xl border bg-card shadow-soft sm:mt-10 md:grid-cols-[.88fr_1.12fr]">
      <div className="relative isolate flex min-h-40 flex-col justify-end overflow-hidden bg-[#103f35] p-7 text-white md:min-h-[30rem] md:p-10">
        <img
          src={manuscript}
          alt=""
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#092e27] via-[#0b3028]/60 to-transparent" />
        <BookOpen className="mb-4 text-[#f1cd87]" size={28} />
        <p className="font-display text-3xl font-semibold">Tarikh-ul-Islam</p>
        <p className="mt-2 text-sm leading-6 text-white/85">
          Write articles, review sources and publish to the library.
        </p>
      </div>
      <div className="flex flex-col justify-center p-6 sm:p-11">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.17em] text-primary">
          <PenLine size={15} /> Editor dashboard
        </p>
        <h1 className="mt-4 text-3xl font-bold">
          {setup
            ? "Set up local access"
            : access === "disabled"
              ? "Setup required"
              : "Editor sign in"}
        </h1>
        {access === "disabled" ? (
          <p className="mt-4 leading-relaxed text-muted-foreground">
            Connect the article database and configure the editor secret on the server to enable
            publishing.
          </p>
        ) : (
          <>
            {setup && (
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Choose a password for this computer. Your drafts and publications will be stored
                locally.
              </p>
            )}
            {expired && (
              <p className="mt-3 text-sm">Your session expired. Sign in to continue editing.</p>
            )}
            <form
              className="mt-6 space-y-4"
              onSubmit={async (event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                const password = String(data.get("password"));
                if (setup && data.get("confirm") !== password) {
                  setMessage("The passwords do not match.");
                  return;
                }
                setMessage("");
                setBusy(true);
                const result = await requestEditor({ action: "login", password, setup });
                setBusy(false);
                if (result.kind === "session" && result.access === "active") onSuccess();
                else
                  setMessage(result.kind === "error" ? result.message : "Sign in is unavailable.");
              }}
            >
              <label className="block text-sm font-semibold">
                Password
                <input
                  type="password"
                  name="password"
                  autoComplete={setup ? "new-password" : "current-password"}
                  minLength={setup ? 12 : 1}
                  maxLength={256}
                  placeholder={setup ? "At least 12 characters" : undefined}
                  required
                  className="mt-2 block w-full rounded-xl border bg-background px-4 py-3 text-base font-normal"
                />
              </label>
              {setup && (
                <label className="block text-sm font-semibold">
                  Confirm password
                  <input
                    type="password"
                    name="confirm"
                    autoComplete="new-password"
                    required
                    maxLength={256}
                    className="mt-2 block w-full rounded-xl border bg-background px-4 py-3 text-base"
                  />
                </label>
              )}
              {message && (
                <p role="alert" className="text-sm text-destructive">
                  {message}
                </p>
              )}
              <button
                disabled={busy}
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground disabled:opacity-60"
              >
                <KeyRound size={16} />
                {busy ? "Please wait…" : setup ? "Create local password" : "Sign in"}
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
