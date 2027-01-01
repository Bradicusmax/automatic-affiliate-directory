import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
export const owner = crypto.randomUUID(),
  other = crypto.randomUUID();
export async function database() {
  const db = new PGlite();
  await db.exec(`create role anon;create role authenticated;create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users values ('${owner}'),('${other}');
 create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid')::uuid $$;`);
  await db.exec(
    readFileSync("supabase/migrations/20261231000100_directory.sql", "utf8"),
  );
  await db.exec(readFileSync("supabase/migrations/20270101000100_widget_selection.sql", "utf8"));
  await db.exec(`set role authenticated; set test.uid='${owner}'`);
  return db;
}
