import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import worker from "../.output/server/index.mjs";
import { openLocalEditor } from "./local-editor.mts";

const origin = "https://tarikh.test";

function request(path) {
  return worker.fetch(new Request(new URL(path, origin)), {}, { waitUntil() {} });
}

async function render(path) {
  const response = await request(path);
  assert.match(response.headers.get("content-type") ?? "", /text\/html/);
  return { status: response.status, html: await response.text() };
}

test("published pages and internal links render in the built Worker", async () => {
  const visited = new Set();
  let pending = [
    "/",
    "/al-andalus",
    "/abbasid",
    "/battles",
    "/first-wahi",
    "/hijrah",
    "/ottoman",
    "/umayyad",
  ];
  const urls = new Set(pending);

  while (pending.length > 0) {
    const batch = pending;
    pending = [];

    await Promise.all(
      batch.map(async (path) => {
        const { status, html } = await render(path);
        assert.equal(status, 200, path);
        assert.ok(html.includes("<h1"), `${path} must render a page heading`);
        visited.add(path);

        for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
          const url = new URL(href, origin + path);
          if (url.origin === origin && !urls.has(url.pathname)) {
            urls.add(url.pathname);
            pending.push(url.pathname);
          }
        }
      }),
    );
  }

  assert.ok(visited.has("/dashboard"));
  assert.ok(visited.size >= 45, `expected at least 45 pages, reached ${visited.size}`);
  console.log(`Verified ${visited.size} pages and their internal links.`);
});

test("missing profiles return 404 with a category-specific fallback", async () => {
  for (const category of ["countries", "empires", "heroes", "scientists"]) {
    const { status, html } = await render(`/${category}/missing-profile`);
    assert.equal(status, 404, category);
    assert.ok(html.includes("This profile doesn&#x27;t exist yet."), category);
    assert.ok(html.includes(`href="/${category}"`), category);
  }
  assert.equal((await render("/unknown-page")).status, 404);
});

test("editor keeps drafts private, rejects stale updates and publishes to article, library and search", async (t) => {
  const local = openLocalEditor(":memory:");
  t.after(() => local.close());
  const password = crypto.randomUUID();
  const env = { ARTICLES: local.ARTICLES, EDITOR_KEY: password };
  const context = { waitUntil() {} };
  let cookie = "";
  async function edit(command, source = origin) {
    const response = await worker.fetch(
      new Request(origin + "/api/editor", {
        method: "POST",
        headers: { "content-type": "application/json", origin: source, cookie },
        body: JSON.stringify(command),
      }),
      env,
      context,
    );
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control"), /no-store/);
    if (response.headers.has("set-cookie")) {
      const header = response.headers.get("set-cookie");
      assert.match(header, /HttpOnly/i);
      assert.match(header, /Secure/i);
      cookie = header.split(";")[0];
    }
    return response.json();
  }
  async function page(path, status = 200) {
    const response = await worker.fetch(new Request(origin + path), env, context);
    assert.equal(response.status, status, path);
    return response.text();
  }
  const slug = "smoke-article";
  const image = readFileSync(new URL("../src/assets/hero-islamic.jpg", import.meta.url));
  const draft = {
    title: "EditorialFixture",
    summary: "Library test",
    category: "Other",
    body: "PrivateFirstDraft",
    references: "",
    alt: "Test cover",
    cover: "data:image/jpeg;base64," + image.toString("base64"),
    notes: "",
  };
  const cover = () => worker.fetch(new Request(origin + "/api/covers/" + slug), env, context);
  const create = { action: "save", intent: "draft", revision: 0, slug, draft };
  assert.equal((await edit(create)).access, "login");
  assert.equal(
    (await edit({ action: "login", setup: false, password }, "https://other.test")).kind,
    "error",
  );
  assert.equal((await edit({ action: "login", setup: false, password: "wrong" })).kind, "error");
  assert.equal((await edit({ action: "login", setup: false, password })).access, "active");
  assert.equal((await edit({ ...create, intent: "publish" })).kind, "error");
  assert.equal((await edit(create)).document.revision, 1);
  assert.equal((await edit(create)).kind, "error");
  assert.equal((await edit({ action: "open", slug })).document.draft.body, draft.body);
  await page("/articles/" + slug, 404);
  assert.equal((await cover()).status, 404);
  assert.ok(!(await page("/library")).includes(draft.title));
  assert.ok(!(await page("/search?q=EditorialFixture")).includes("/articles/" + slug));
  const publish = {
    ...create,
    revision: 1,
    intent: "publish",
    draft: { ...draft, body: "PublicEdition", references: "Fixture, page 1" },
  };
  assert.equal((await edit(publish)).document.liveRevision, 2);
  const response = await cover();
  assert.equal(response.headers.get("content-type"), "image/jpeg");
  assert.ok(image.equals(Buffer.from(await response.arrayBuffer())));
  assert.ok((await page("/library")).includes(draft.title));
  assert.ok((await page("/search?q=PublicEdition")).includes("/articles/" + slug));
  assert.equal((await edit({ ...create, revision: 2 })).document.revision, 3);
  const published = await page("/articles/" + slug);
  assert.ok(!published.includes("data:image/jpeg;base64,"));
  assert.ok(published.includes("PublicEdition") && !published.includes("PrivateFirstDraft"));
  assert.equal((await edit({ ...publish, revision: 2 })).kind, "error");
  assert.equal(
    (await edit({ ...create, intent: "unpublish", revision: 3 })).document.liveRevision,
    null,
  );
  assert.equal((await cover()).status, 404);
  await page("/articles/" + slug, 404);
  assert.ok(!(await page("/library")).includes(draft.title));
  const oldCookie = cookie;
  await edit({ action: "logout" });
  cookie = oldCookie;
  assert.equal((await edit({ action: "open", slug })).access, "login");
});

test("search finds existing content and safely renders empty or invalid queries", async () => {
  const home = await render("/");
  assert.ok(home.html.includes('action="/search"'));
  assert.ok(home.html.includes('name="q"'));

  for (const [query, expectedPath] of [
    ["Ibn Sina", "/scientists/ibn-sina"],
    ["Al Andalus", "/al-andalus"],
    ["Hijrah", "/hijrah"],
  ]) {
    const { status, html } = await render(`/search?q=${encodeURIComponent(query)}`);
    assert.equal(status, 200, query);
    assert.ok(html.includes(`href="${expectedPath}"`), query);
  }

  assert.ok((await render("/search")).html.includes("Enter a name, place, or event to search."));
  assert.ok((await render("/search?q=no-matching-history-entry")).html.includes("No results"));
  for (const [path, destination] of [
    ["/search?q=%7B%22nested%22%3Atrue%7D", "/search"],
    [`/search?q=${"x".repeat(1024)}`, `/search?q=${"x".repeat(100)}`],
  ]) {
    const response = await request(path);
    assert.equal(response.status, 307);
    assert.equal(response.headers.get("location"), destination);
    assert.equal((await render(destination)).status, 200);
  }
});
