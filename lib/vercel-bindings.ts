// Stands in for Cloudflare on Vercel, where next.config.ts swaps it in for "@opennextjs/cloudflare".
// The databases are built in memory from the migrations and the photos are read from the repository.
// shortcut: nothing saved here lasts (visit counts, admin edits) and there is no rate limit;
// both come back when the site is deployed to Cloudflare.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

class Statement {
  constructor(
    private db: DatabaseSync,
    private sql: string,
    private values: (string | number | null)[] = [],
  ) {}

  bind(...values: unknown[]) {
    // D1 takes booleans and undefined; SQLite does not.
    const plain = values.map((v) => (typeof v === "boolean" ? Number(v) : (v ?? null)) as string | number | null);
    return new Statement(this.db, this.sql, plain);
  }

  rows<T = Record<string, unknown>>(): T[] {
    // Copied into plain objects: React refuses to pass SQLite's own to the browser.
    return this.db.prepare(this.sql).all(...this.values).map((row) => ({ ...row }) as T);
  }

  async all<T>() {
    return { results: this.rows<T>(), success: true };
  }

  async run() {
    return this.all();
  }

  async first<T>(): Promise<T | null> {
    return this.rows<T>()[0] ?? null;
  }
}

function database(folder: string) {
  let db: DatabaseSync | undefined;
  const open = () => {
    if (db) return db;
    const fresh = new DatabaseSync(":memory:");
    const path = join(/* turbopackIgnore: true */ process.cwd(), folder);
    for (const file of readdirSync(path).filter((name) => name.endsWith(".sql")).sort()) {
      fresh.exec(readFileSync(join(path, file), "utf8"));
    }
    return (db = fresh);
  };
  return {
    prepare: (sql: string) => new Statement(open(), sql),
    async batch(statements: Statement[]) {
      open().exec("BEGIN");
      try {
        const results = statements.map((statement) => ({ results: statement.rows(), success: true }));
        open().exec("COMMIT");
        return results;
      } catch (error) {
        open().exec("ROLLBACK");
        throw error;
      }
    },
  };
}

function bucket(folder: string) {
  return {
    async get(key: string) {
      let bytes: Buffer<ArrayBuffer>;
      try {
        bytes = Buffer.from(readFileSync(join(/* turbopackIgnore: true */ process.cwd(), folder, key)));
      } catch {
        return null;
      }
      const blob = new Blob([bytes]);
      return { httpEtag: `"${bytes.length}"`, body: blob.stream(), arrayBuffer: () => blob.arrayBuffer() };
    },
  };
}

const env = {
  DB: database("migrations"),
  SITE_DB: database("site/migrations"),
  MEDIA: bucket("media"),
  SITE_MEDIA: bucket("site/media"),
  PUBLIC_LIMIT: { limit: async () => ({ success: true }) },
};

export async function getCloudflareContext() {
  return { env };
}
