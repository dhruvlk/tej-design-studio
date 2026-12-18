// Applies the real migrations and seed to an in-process Postgres (PGlite) with one user per role.
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import fs from 'node:fs';

export const db = new PGlite({ extensions: { pgcrypto } });
export const users = {};

/** Run a query as a role inside a rolled-back transaction. */
export async function as(who, sql, params = []) {
  let result;
  await db.transaction(async (tx) => {
    const id = users[who];
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(id ? { sub: id } : {})]);
    await tx.exec(`set local role ${id ? 'authenticated' : 'anon'}`);
    result = await tx.query(sql, params);
    await tx.rollback();
  });
  return result;
}
export async function prepare() {
  // The parts of Supabase the migrations rely on.
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema extensions; create schema auth; create schema storage;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
    grant usage on schema auth, public, storage to anon, authenticated;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security; grant all on storage.objects to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;`);
  for (const f of fs.readdirSync('supabase/migrations').sort()) await db.exec(fs.readFileSync(`supabase/migrations/${f}`, 'utf8'));
  const seed = fs.readFileSync('supabase/seed.sql', 'utf8');
  await db.exec(seed);
  await db.exec(seed); // must be repeatable
  for (const [name, role, active] of [['super', 'super_admin', true], ['admin', 'admin', true], ['editor', 'editor', true], ['pending', 'editor', false]]) {
    const { rows } = await db.query(`insert into auth.users (email) values ($1) returning id`, [`${name}@example.test`]);
    users[name] = rows[0].id;
    await db.query('update public.profiles set role = $2, is_active = $3 where id = $1', [rows[0].id, role, active]);
  }
  await db.exec(`update public.projects set status = 'draft' where slug = 'white-terrace-offices';
                 update public.blogs set published_at = now() + interval '2 days' where slug = 'designing-with-daylight';`);
}
