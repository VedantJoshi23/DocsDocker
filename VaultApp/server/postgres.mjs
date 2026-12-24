/** As much of Supabase as the scripts build on, in a small Postgres. For checks only. */
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';

export async function newPostgres() {
  const db = new PGlite();
  // As wide open as these parts can be there.
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema storage;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint);
    create table storage.objects (bucket_id text, name text, unique (bucket_id, name));
    alter table storage.objects enable row level security;
    create function storage.foldername(name text) returns text[] language sql as
      $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
    grant usage on schema public, auth, storage to anon, authenticated;
    grant all on storage.objects to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
  `);
  return {
    db,
    runScript: name =>
      db.exec(readFileSync(new URL(name, import.meta.url), 'utf8')),
    /** Runs one question as a signed-in person, or as nobody. */
    as: async (who, sql, params = []) => {
      await db.exec(
        who
          ? `set role authenticated; set request.jwt.claim.sub = '${who}'`
          : "set role anon; set request.jwt.claim.sub = ''",
      );
      try {
        return (await db.query(sql, params)).rows;
      } finally {
        await db.exec('reset role');
      }
    },
  };
}
