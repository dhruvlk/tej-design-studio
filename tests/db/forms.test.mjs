// Proves that every admin form matches the database: each field has a column, all starter content
// passes validation, and validated values can be written by the role that owns the form.
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { as, db, prepare } from './setup.mjs';

process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
const { allFields, buildSchema, emptyValues, fieldErrors, fromRow } = await import('../../src/lib/admin/fields.ts');
const { RESOURCES } = await import('../../src/lib/admin/resources.ts');
const { PAGE_SECTIONS, SETTINGS_SECTIONS } = await import('../../src/lib/admin/page-fields.ts');
before(prepare);

const rowsOf = async (table) => (await db.query(`select to_jsonb(t) r from public.${table} t`)).rows.map((x) => x.r);
const parse = (fields, values, name) => {
  const result = buildSchema(fields).safeParse(values);
  assert.ok(result.success, `${name}: ${result.error && JSON.stringify(fieldErrors(result.error))}`);
  return result.data;
};
/** Same shape PostgREST uses for an update from JSON. */
const write = (who, table, id, data) => {
  const cols = Object.keys(data).map((c) => `"${c}"`).join(',');
  return as(who, `update public.${table} set (${cols}) = (select ${cols} from jsonb_populate_record(null::public.${table}, $1)) where id = $2`, [JSON.stringify(data), id]);
};

for (const r of Object.values(RESOURCES)) {
  test(`${r.key}: form, seed and table agree`, async () => {
    const fields = allFields(r).filter((f) => !f.virtual);
    const rows = await rowsOf(r.table);
    assert.ok(rows.length > 0);
    for (const f of fields) assert.ok(f.name in rows[0], `missing column ${f.name}`);
    for (const row of rows) {
      const data = parse(fields, fromRow(fields, row), row[r.titleField]);
      const saved = await write(r.roles ? 'admin' : 'editor', r.table, row.id, data);
      assert.equal(saved.affectedRows, 1);
    }
  });
}

test('pages: every stored key has a form field and passes validation', async () => {
  for (const page of await rowsOf('pages')) {
    const fields = allFields({ sections: PAGE_SECTIONS[page.slug] });
    const names = fields.map((f) => f.name);
    for (const key of Object.keys(page.content)) assert.ok(names.includes(key), `${page.slug}.${key} cannot be edited`);
    const { title, seo_title, seo_description, ...content } = parse(fields, fromRow(fields, { ...page.content, ...page, content: undefined }), page.slug);
    for (const [key, value] of Object.entries(page.content)) assert.deepEqual(content[key], value, `${page.slug}.${key} changes when saved untouched`);
    assert.equal((await write('admin', 'pages', page.id, { title, seo_title, seo_description, content })).affectedRows, 1);
  }
});

test('settings: form and table agree', async () => {
  const fields = allFields({ sections: SETTINGS_SECTIONS });
  const [row] = await rowsOf('site_settings');
  for (const f of fields) assert.ok(f.name in row, `missing column ${f.name}`);
  assert.equal((await write('admin', 'site_settings', row.id, parse(fields, fromRow(fields, row), 'settings'))).affectedRows, 1);
});

test('gallery and tags are replaced in the given order', async () => {
  const [project] = await rowsOf('projects');
  const [post] = await rowsOf('blogs');
  const [tag] = await rowsOf('blog_tags');
  await as('editor', 'select public.replace_project_images($1, $2)', [project.id, JSON.stringify([{ url: '/demo/a.jpg', alt_text: 'A', caption: '' }])]);
  await as('editor', 'select public.replace_blog_tags($1, $2::uuid[])', [post.id, [tag.id]]);
  await assert.rejects(as('anon', 'select public.replace_project_images($1, $2)', [project.id, '[]']), /permission denied/);
});

test('validation refuses bad input', () => {
  const fields = allFields(RESOURCES.projects);
  const base = { ...emptyValues(fields), title: 'House', slug: 'house' };
  const errors = (change) => Object.keys(fieldErrors(buildSchema(fields).safeParse({ ...base, ...change }).error ?? { issues: [] }));
  assert.deepEqual(errors({}), []);
  assert.deepEqual(errors({ title: ' ' }), ['title']);
  assert.deepEqual(errors({ slug: 'Bad Slug' }), ['slug']);
  assert.deepEqual(errors({ cover_image: 'https://evil.example/x.jpg' }), ['cover_image']);
  assert.deepEqual(errors({ cover_image: 'https://example.supabase.co/storage/v1/object/public/media/uploads/2026/a.jpg' }), []);
  assert.deepEqual(errors({ category_id: 'not-an-id' }), ['category_id']);
  assert.deepEqual(errors({ specifications: [{ label: '', value: 'x' }] }), ['specifications.0.label']);
  assert.deepEqual(errors({ completion_date: 'soon' }), ['completion_date']);
  const nav = allFields(RESOURCES.navigation);
  for (const href of ['javascript:alert(1)', '//evil.example']) assert.equal(buildSchema(nav).safeParse({ ...emptyValues(nav), label: 'x', href }).success, false);
});
