export async function readSetting(db: D1Database, key: string): Promise<string | null> {
  const row = await db.prepare("SELECT value FROM settings WHERE key = ?").bind(key).first<{ value: string }>();
  return row?.value ?? null;
}

/** Every setting in one query, for pages that need many. */
export async function readSettings(db: D1Database): Promise<(key: string) => string> {
  const { results } = await db.prepare("SELECT key, value FROM settings").all<{ key: string; value: string }>();
  const values = new Map(results.map((row) => [row.key, row.value]));
  return (key) => {
    const value = values.get(key);
    if (value === undefined) throw new Error(`Missing setting: ${key}`);
    return value;
  };
}
