// Checks row level security for every role against the real migrations. Run with: npm run test:db
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { as, db, prepare, users } from './setup.mjs';

const denied = (who, sql) => assert.rejects(as(who, sql), /permission denied|row-level security/);
const count = async (who, sql) => (await as(who, sql)).rows.length;
before(prepare);

test('seed is complete and repeatable', async () => {
  const n = async (t) => (await db.query(`select count(*)::int n from public.${t}`)).rows[0].n;
  assert.deepEqual([await n('projects'), await n('project_categories'), await n('blogs'), await n('services'), await n('testimonials'), await n('team_members')], [12, 6, 6, 5, 4, 3]);
});

test('all 18 tables exist with RLS enabled', async () => {
  const { rows } = await db.query(`select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'`);
  assert.equal(rows.length, 18);
  assert.ok(rows.every((r) => r.relrowsecurity));
});

test('visitors see published content only', async () => {
  assert.equal(await count('anon', 'select id from public.projects'), 11);
  assert.equal(await count('anon', 'select id from public.blogs'), 5);
  assert.equal(await count('anon', `select i.id from public.project_images i where project_id = (select id from public.projects where slug = 'white-terrace-offices')`), 0);
  for (const t of ['profiles', 'media', 'enquiries', 'enquiry_notes', 'activity_logs']) await denied('anon', `select * from public.${t}`);
});

test('visitors and inactive accounts cannot write', async () => {
  for (const t of ['projects', 'blogs', 'services', 'enquiries', 'site_settings']) await denied('anon', `delete from public.${t}`);
  await denied('anon', `insert into public.enquiries (name, email, message) values ('Abc', 'a@b.co', 'long enough text')`);
  await denied('pending', `insert into public.projects (title, slug) values ('x', 'x')`);
  assert.equal((await as('pending', `update public.projects set title = 'hacked'`)).affectedRows, 0);
  assert.equal(await count('pending', 'select id from public.enquiries'), 0);
  assert.equal((await as('pending', `update public.profiles set is_active = true, role = 'super_admin'`)).affectedRows, 0);
});

test('editors write content but cannot delete it, change settings or read enquiries', async () => {
  await as('editor', `insert into public.projects (title, slug) values ('New', 'new')`);
  assert.equal((await as('editor', `update public.projects set title = 'Edited'`)).affectedRows, 12);
  assert.equal((await as('editor', 'delete from public.projects')).affectedRows, 0);
  assert.equal((await as('editor', `update public.site_settings set email = 'x@y.co'`)).affectedRows, 0);
  assert.equal((await as('editor', `update public.pages set title = 'x'`)).affectedRows, 0);
  assert.equal(await count('editor', 'select id from public.enquiries'), 0);
  assert.equal((await as('editor', `update public.profiles set role = 'super_admin'`)).affectedRows, 0);
  await as('editor', `insert into storage.objects (bucket_id, name) values ('media', 'a.jpg')`);
  await denied('anon', `insert into storage.objects (bucket_id, name) values ('media', 'a.jpg')`);
});

test('admins manage content, settings and enquiries but not roles', async () => {
  assert.equal((await as('admin', 'delete from public.projects')).affectedRows, 12);
  assert.equal((await as('admin', `update public.site_settings set email = 'x@y.co'`)).affectedRows, 1);
  assert.equal(await count('admin', 'select id from public.enquiries'), 3);
  assert.equal((await as('admin', `update public.profiles set role = 'super_admin'`)).affectedRows, 0);
  assert.equal(await count('admin', 'select id from public.activity_logs'), 0);
});

test('super admin manages roles, and the last one is protected', async () => {
  assert.equal((await as('super', `update public.profiles set role = 'admin' where email = 'editor@example.test'`)).affectedRows, 1);
  await assert.rejects(as('super', `update public.profiles set is_active = false where email = 'super@example.test'`), /At least one active super admin/);
});

test('enquiry RPC validates and rate limits', async () => {
  const send = (email) => db.query(`select public.submit_enquiry('Test Person', $1, '', 'Office', '', 'A message long enough to pass', 'iphash')`, [email]);
  for (let i = 0; i < 3; i++) await send('visitor@example.test');
  await assert.rejects(send('visitor@example.test'), /rate_limited/);
  await assert.rejects(db.query(`select public.submit_enquiry('T', 'bad', '', '', '', 'short')`), /check constraint/);
  await as('anon', `select public.submit_enquiry('Anon Person', 'anon@example.test', '', '', '', 'A message long enough to pass')`);
});

test('gallery and tags are replaced in order, and edits are logged', async () => {
  const pid = (await db.query(`select id from public.projects where slug = 'minimalist-luxury-villa'`)).rows[0].id;
  await db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: users.editor })]);
    await tx.exec('set local role authenticated');
    await tx.query('select public.replace_project_images($1, $2)', [pid, JSON.stringify([{ url: '/b.jpg', alt_text: 'b' }, { url: '/a.jpg' }])]);
    assert.deepEqual((await tx.query('select url from public.project_images where project_id = $1 order by sort_order', [pid])).rows.map((r) => r.url), ['/b.jpg', '/a.jpg']);
    await tx.query(`update public.projects set title = 'Logged' where id = $1`, [pid]);
    await tx.exec('reset role');
    assert.equal((await tx.query(`select summary from public.activity_logs order by created_at desc limit 1`)).rows[0].summary, 'Logged');
    await tx.rollback();
  });
  await denied('anon', `select public.replace_project_images('${pid}', '[]')`);
});
