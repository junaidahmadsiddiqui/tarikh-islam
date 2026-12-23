<div align="center">

<img src="public/favicon.png" width="88" height="88" alt="" />

# Tarikh-ul-Islam

**Explore Islamic history through the people, places, and events that shaped it.**

[Visit the website](https://junaidahmadsiddiqui-tarikh-islam.junaidahmadsiddiqui.workers.dev/) · [Explore the timeline](https://junaidahmadsiddiqui-tarikh-islam.junaidahmadsiddiqui.workers.dev/timeline) · [Run locally](#run-locally) · [Contribute](#contribute)

</div>

Tarikh-ul-Islam is a free educational project for readers who want to follow Islamic history across centuries and regions. The collection includes the Seerah of Prophet Muhammad ﷺ, the Rightly Guided Caliphs, Muslim civilizations, and the history of scholarship. Our long-term aim is to trace that history from the earliest prophets to the modern era, with references readers can check for themselves.

## Where to begin

| If you're curious about…                                      | Start here                                                                                                          |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| How the Muslim community took shape in Madinah                | [The Hijrah to Madinah](https://junaidahmadsiddiqui-tarikh-islam.junaidahmadsiddiqui.workers.dev/hijrah)            |
| Who led the community after Prophet Muhammad ﷺ                | [The Khulafa Rashidin](https://junaidahmadsiddiqui-tarikh-islam.junaidahmadsiddiqui.workers.dev/khulafa)            |
| How medicine and philosophy intersected in one scholar’s life | [Ibn Sina (Avicenna)](https://junaidahmadsiddiqui-tarikh-islam.junaidahmadsiddiqui.workers.dev/scientists/ibn-sina) |

## What’s in this repository

The public site and the latest code on `main` can be at different stages of release. You can try all of the following locally.

- **Browse** the timeline, Seerah, Palestine, empires, countries, and profiles of scholars, scientists, and historical figures.
- **Search** topic headings, article text, and profiles. Try `Ibn Sina`, `Al-Andalus`, or `Uthman ibn Affan`. Copy the results URL to share a search.
- **Read** in light or dark mode. Sound effects and vibration are off by default. Use the sliders icon in the header to enable either on supported devices.
- **Publish** through a single-editor dashboard. Write drafts, add a cover and references, preview the reader’s view, and publish to the Library.

### How search works

Search looks for every word in the query, in any order. It ignores capitalization and handles punctuation and many diacritics. For example, `Al Andalus` matches `Al-Andalus`, and `Uthmān` matches `Uthman`.

Spelling variants still matter. To find the section on the third caliph, use `Uthman ibn Affan`. Linking `Usman`, `Uthman`, and `عثمان` to the same person is on the roadmap. Names shared by several people will also need context, such as a family name, place, or era.

## Run locally

Use [Node.js 24](https://nodejs.org/), npm, and [Git](https://git-scm.com/). The local editor uses SQLite built into Node.js.

```sh
git clone https://github.com/junaidahmadsiddiqui/tarikh-islam.git
cd tarikh-islam
npm ci
npm run dev
```

Open the local address printed by Vite. Search for `Hijrah` and open **The Hijrah to Madinah** to check your setup.

### Publish your first article

1. Open `/dashboard` at the same local address. On first use, create a password of at least 12 characters and store it in a password manager.
2. Choose **New article**, enter a title, and select **Save draft**.
3. Add a summary, article text, and sources, one reference per line. Use **Historical context** to explain differing accounts. If you upload a cover, add an image description.
4. Select **Preview** and check the wording and citations. Choose **Publish** when ready.
5. Open `/library` or search for the title. The reader page has its own URL under `/articles/`.

After publication, **Save draft** keeps edits private while readers see the last published version. **Publish changes** updates that version. **Unpublish** removes it from public view and keeps the draft.

> [!IMPORTANT]
> Local development and preview share `~/.tarikh-islam/editor.sqlite`. Back up this file to keep your work. To use another location, set `TARIKH_DATA_DIR` to a private directory outside the repository. Local articles and passwords stay on your computer.

### Check your changes

```sh
npm run typecheck
npm run lint
npm run build
npm run test:smoke
```

The smoke tests run against the compiled Worker, so build first. They check internal links, missing pages, search, draft privacy, conflicting edits, and publication. The editor tests use an in-memory database.

| Command             | Purpose                                                  |
| ------------------- | -------------------------------------------------------- |
| `npm run preview`   | Serve the production build locally after `npm run build` |
| `npm run build:dev` | Build using Vite’s development mode                      |
| `npm run format`    | Rewrite project files using Prettier                     |

## Code guide

The app uses React 19, TypeScript, TanStack Start and Router, and Tailwind CSS 4. Vite and Nitro build the app for Cloudflare Workers.

| Task                                          | Start with                                                                                         |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Edit an existing topic or profile             | [Topics](src/content/topics.ts) and [people, places, and empires](src/content/people.ts)           |
| Change the homepage or shared navigation      | [Site components](src/components/site/)                                                            |
| Follow a query from the URL to the results    | [Search route](src/routes/search.tsx) and [search index](src/lib/history-search.ts)                |
| Work on the dashboard                         | [Dashboard route](src/routes/dashboard.tsx) and [editor components](src/components/editor/)        |
| Change article validation or publishing rules | [Article schemas](src/lib/articles.ts) and [editor API](src/lib/editor.server.ts)                  |
| Inspect storage and public queries            | [Article store](src/lib/article-store.server.ts) and [database schema](migrations/0001_editor.sql) |
| Check expected behavior                       | [Smoke tests](scripts/site-smoke.test.mjs)                                                         |

The dashboard manages database articles. The original topics and profiles live in TypeScript files. Search brings both collections together.

## Cloudflare setup

The production build generates `.output/server/wrangler.json`. The public site can serve bundled content independently. To enable the dashboard on a Worker, configure the following for the target environment.

| Requirement    | Configuration                                                                                                                       |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Database       | Apply [the editor migration](migrations/0001_editor.sql) to the target Cloudflare D1 database.                                      |
| Worker binding | Bind that D1 database as `ARTICLES`. Verify the binding in the deployment configuration after building.                             |
| Editor sign-in | Store an independent random value of 32–256 characters as the Worker secret `EDITOR_KEY`. Use it as the editor password over HTTPS. |

Keep the secret out of Git and client-side environment variables. After deployment, check that `/dashboard` shows the sign-in form and that a private draft stays out of public search.

## Historical sources and editorial standards

Citation coverage is a work in progress. The editor requires a reference before publication. Human review establishes whether a source supports the claim.

- **Make references traceable.** Give the surah and ayah for a Qur’anic passage. For hadith, include the collection and reference number, with attribution for any grading. For books, include the author, title, edition, and page where possible.
- **Explain the evidence.** Distinguish a historical report from a later scholar’s interpretation. Where accounts differ, cite the relevant sources and explain the disagreement.
- **Check the details.** Review names, dates, translations, and honorifics. Verify AI-assisted drafts against the cited works.

## Roadmap

- **Research** — expand citations, review existing articles, and connect related people, places, and events.
- **Languages** — support alternate spellings, multilingual search, translations, and right-to-left reading in Arabic and Urdu.
- **Learning** — add interactive maps, quizzes, bookmarks, reading progress, documentaries, and a research assistant that cites its sources.
- **Mobile** — bring the reading experience to a dedicated app.

## Contribute

[Open an issue](https://github.com/junaidahmadsiddiqui/tarikh-islam/issues) to report a bug, suggest a correction, or discuss a larger feature.

For a **historical correction**, include the page link, the exact passage, your proposed wording, and a reference a reviewer can locate. For a **bug**, include the steps to reproduce it, the expected behavior, and your device and browser.

For code contributions, run the checks above and include the results in your pull request. Screenshots help reviewers assess changes to the reading experience on mobile and desktop.

## License

The project’s license is still under consideration.
