CREATE TABLE IF NOT EXISTS articles (
  slug TEXT PRIMARY KEY,
  draft TEXT NOT NULL,
  published TEXT,
  search_text TEXT,
  updated_at INTEGER NOT NULL,
  published_at INTEGER,
  revision INTEGER NOT NULL,
  live_revision INTEGER
);

CREATE INDEX IF NOT EXISTS articles_updated ON articles(updated_at DESC, slug);
CREATE INDEX IF NOT EXISTS articles_published ON articles(published_at DESC, slug)
  WHERE published_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS editor_sessions (
  digest TEXT PRIMARY KEY,
  expires INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS editor_limits (
  client TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
