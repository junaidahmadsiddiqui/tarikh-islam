import { timingSafeEqual } from "node:crypto";
import { getCookie, setCookie } from "@tanstack/react-start/server";
import { editorCommand, publishSchema, type EditorResponse } from "./articles";
import { editorEnv, isLoopback, manageArticle, rows } from "./article-store.server";

const cookieName = "tarikh_editor";
const lifetime = 8 * 60 * 60;
const encoder = new TextEncoder();
async function digest(text: string) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(text)));
}

async function sessionDigest(token: string, secret: string) {
  const bytes = await digest(secret + ":" + token);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function editorAction(request: Request): Promise<EditorResponse> {
  const url = new URL(request.url);
  if (
    request.headers.get("origin") !== url.origin ||
    request.headers.get("content-type") !== "application/json"
  ) {
    return { kind: "error", message: "Open the dashboard on this site and try again." };
  }
  const environment = await editorEnv(request);
  const db = environment.ARTICLES;
  const local = isLoopback(request) ? environment.localAdmin : undefined;
  const key = environment.EDITOR_KEY ?? "";
  if (!db || (!local && (key.length < 32 || url.protocol !== "https:"))) {
    return { kind: "session", access: "disabled" };
  }
  const maxBytes = 900000;
  if (Number(request.headers.get("content-length")) > maxBytes) {
    return {
      kind: "error",
      message: "The article is too large. Try a smaller image or shorter text.",
    };
  }
  const raw = await request.text();
  if (encoder.encode(raw).length > maxBytes)
    return { kind: "error", message: "Article too large." };
  let input: unknown;
  try {
    input = JSON.parse(raw);
  } catch {
    return { kind: "error", message: "Invalid request." };
  }
  const parsed = editorCommand.safeParse(input);
  if (!parsed.success) return { kind: "error", message: parsed.error.issues[0].message };
  const command = parsed.data;
  const now = Date.now();
  const cookieOptions = {
    path: "/api/editor",
    secure: url.protocol === "https:",
    httpOnly: true,
    sameSite: "strict" as const,
  };
  const cookie = getCookie(cookieName);
  const session = cookie ? await sessionDigest(cookie, key) : "";
  const setup = !!local && !local.configured();

  if (command.action === "logout") {
    if (session) await db.prepare("DELETE FROM editor_sessions WHERE digest=?").bind(session).run();
    setCookie(cookieName, "", { ...cookieOptions, maxAge: 0 });
    return { kind: "session", access: "login" };
  }

  if (command.action === "login") {
    if (command.setup !== setup)
      return { kind: "error", message: "Access settings changed. Refresh the page to sign in." };
    if (setup && command.password.trim().length < 12)
      return { kind: "error", message: "Choose at least 12 characters." };
    const client = local ? "local" : (request.headers.get("cf-connecting-ip") ?? "unknown");
    await db.prepare("DELETE FROM editor_limits WHERE expires <= ?").bind(now).run();
    const [limit] = await rows<{ attempts: number }>(
      db,
      "INSERT INTO editor_limits (client, attempts, expires) VALUES (?,1,?) ON CONFLICT(client) DO UPDATE SET attempts=attempts+1 RETURNING attempts",
      client,
      now + 300000,
    );
    if (limit.attempts > 8)
      return { kind: "error", message: "Too many attempts. Try again in five minutes." };
    const valid = local
      ? local.verify(command.password, setup)
      : timingSafeEqual(await digest(command.password), await digest(key));
    if (!valid)
      return { kind: "error", message: "Could not sign in. Check your password and try again." };
    await db.prepare("DELETE FROM editor_limits WHERE client=?").bind(client).run();
    await db
      .prepare("DELETE FROM editor_sessions WHERE expires <= ? OR digest=?")
      .bind(now, session)
      .run();
    const token = crypto.randomUUID() + crypto.randomUUID();
    await db
      .prepare("INSERT INTO editor_sessions (digest, expires) VALUES (?,?)")
      .bind(await sessionDigest(token, key), now + lifetime * 1000)
      .run();
    setCookie(cookieName, token, { ...cookieOptions, maxAge: lifetime });
    return { kind: "session", access: "active" };
  }

  const active =
    session &&
    (await rows(db, "SELECT 1 FROM editor_sessions WHERE digest=? AND expires>?", session, now))
      .length;
  if (!active) return { kind: "session", access: setup ? "setup" : "login" };
  if (command.action === "session") return { kind: "session", access: "active" };
  if (command.action === "save" && command.intent === "publish") {
    const result = publishSchema.safeParse(command.draft);
    if (!result.success) return { kind: "error", message: result.error.issues[0].message };
  }
  return manageArticle(db, command);
}

export async function handleEditor(request: Request) {
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  try {
    return Response.json(await editorAction(request), { headers });
  } catch (error) {
    console.error("Editor request failed", error instanceof Error ? error.name : "Unknown error");
    return Response.json(
      { kind: "error", message: "Could not reach the article store. Please try again." },
      { headers, status: 503 },
    );
  }
}
