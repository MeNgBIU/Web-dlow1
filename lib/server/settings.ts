// Small choices of one signed-in person. Always read and written with that person's own id.
import { getDb } from "./db";

export function readSetting(user: string, key: string): unknown {
  const r = getDb().prepare("SELECT value FROM user_settings WHERE user = ? AND key = ?").get(user, key) as { value: string } | undefined;
  return r ? JSON.parse(r.value) : null;
}
export function writeSetting(user: string, key: string, value: unknown) {
  getDb()
    .prepare("INSERT INTO user_settings (user, key, value, updated) VALUES (?, ?, ?, ?) ON CONFLICT (user, key) DO UPDATE SET value = excluded.value, updated = excluded.updated")
    .run(user, key, JSON.stringify(value), Date.now());
}
