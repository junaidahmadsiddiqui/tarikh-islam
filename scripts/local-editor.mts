import { mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

export function openLocalEditor(
  directory = process.env.TARIKH_DATA_DIR || join(homedir(), ".tarikh-islam"),
) {
  if (directory !== ":memory:") mkdirSync(directory, { recursive: true, mode: 0o700 });
  const database = new DatabaseSync(
    directory === ":memory:" ? directory : join(directory, "editor.sqlite"),
  );
  database.exec("PRAGMA busy_timeout = 3000");
  database.exec(readFileSync(new URL("../migrations/0001_editor.sql", import.meta.url), "utf8"));
  database.exec(
    "CREATE TABLE IF NOT EXISTS local_admin (id INTEGER PRIMARY KEY CHECK (id = 1), salt TEXT NOT NULL, hash TEXT NOT NULL)",
  );
  function account() {
    return database.prepare("SELECT salt, hash FROM local_admin WHERE id = 1").get() as
      { salt: string; hash: string } | undefined;
  }
  return {
    ARTICLES: {
      prepare(sql: string) {
        const statement = database.prepare(sql);
        return {
          bind(...args: (string | number | null)[]) {
            return {
              async all<T>() {
                return { results: statement.all(...args) as T[] };
              },
              async run() {
                return { meta: { changes: Number(statement.run(...args).changes) } };
              },
            };
          },
        };
      },
    },
    localAdmin: {
      configured: () => !!account(),
      verify(password: string, setup: boolean) {
        if (setup) {
          const salt = randomBytes(16).toString("hex");
          const hash = scryptSync(password, salt, 64).toString("hex");
          return (
            database.prepare("INSERT OR IGNORE INTO local_admin VALUES (1, ?, ?)").run(salt, hash)
              .changes === 1
          );
        }
        const row = account();
        return (
          !!row && timingSafeEqual(scryptSync(password, row.salt, 64), Buffer.from(row.hash, "hex"))
        );
      },
    },
    close: () => database.close(),
  };
}

let localEditor: ReturnType<typeof openLocalEditor> | undefined;
export function getLocalEditor() {
  return (localEditor ??= openLocalEditor());
}
