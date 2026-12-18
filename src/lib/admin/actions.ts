'use server';

import { z } from 'zod';
import { allFields, buildSchema, fieldErrors, type Values } from '@/lib/admin/fields';
import { PAGE_SECTIONS, SETTINGS_SECTIONS, type PageSlug } from '@/lib/admin/page-fields';
import { getResource } from '@/lib/admin/resources';
import { check, refreshSite, run, type Result } from '@/lib/admin/result';
import { ActionError, ADMIN_ROLES, authorise } from '@/lib/auth';
import { cleanHtml } from '@/lib/sanitize';

const uuid = z.uuid();
const invalid = (error: z.ZodError): Result<never> => ({ ok: false, message: 'Please check the highlighted fields.', errors: fieldErrors(error) });

function resourceOrThrow(key: string) {
  const resource = getResource(key);
  if (!resource) throw new ActionError('Unknown content type.');
  return resource;
}

export async function saveResource(key: string, id: string | null, values: Values, status?: 'draft' | 'published'): Promise<Result<{ id: string }>> {
  return run<{ id: string }>(async () => {
    const r = resourceOrThrow(key);
    const { supabase, profile } = await authorise(r.roles);
    const fields = allFields(r);
    const parsed = buildSchema(fields).safeParse(values);
    if (!parsed.success) return invalid(parsed.error);

    const row: Values = {};
    const linked: Values = {};
    for (const f of fields) (f.virtual ? linked : row)[f.name] = f.type === 'richtext' ? cleanHtml(String(parsed.data[f.name])) : parsed.data[f.name];

    if (r.publishable) {
      const next = z.enum(['draft', 'published']).parse(status ?? 'draft');
      row.status = next;
      if (key === 'blogs' && next === 'published') row.published_at ??= new Date().toISOString();
      if (key === 'projects' && next === 'published') {
        const current = id ? (await supabase.from('projects').select('published_at').eq('id', uuid.parse(id)).maybeSingle()).data : null;
        row.published_at = current?.published_at ?? new Date().toISOString();
      }
    }

    let saved: string;
    if (id) {
      const { data, error } = await supabase.from(r.table).update(row).eq('id', uuid.parse(id)).select('id').maybeSingle();
      check(error);
      if (!data) throw new ActionError(`This ${r.singular} no longer exists, or your role cannot change it.`);
      saved = data.id;
    } else {
      if (key === 'projects' || key === 'blogs') row.created_by = profile.id;
      const { data, error } = await supabase.from(r.table).insert(row).select('id').single();
      check(error);
      saved = data!.id;
    }
    if (key === 'projects') check((await supabase.rpc('replace_project_images', { p_project_id: saved, p_images: linked.images })).error);
    if (key === 'blogs') check((await supabase.rpc('replace_blog_tags', { p_blog_id: saved, p_tag_ids: linked.tags })).error);

    refreshSite();
    const noun = r.singular[0].toUpperCase() + r.singular.slice(1);
    return { ok: true, data: { id: saved }, message: r.publishable ? (status === 'published' ? `${noun} published.` : `${noun} saved as draft.`) : `${noun} saved.` };
  });
}

export async function deleteResource(key: string, id: string): Promise<Result> {
  return run(async () => {
    const r = resourceOrThrow(key);
    const { supabase } = await authorise(ADMIN_ROLES);
    const { data, error } = await supabase.from(r.table).delete().eq('id', uuid.parse(id)).select('id');
    check(error);
    if (!data?.length) throw new ActionError(`This ${r.singular} was already deleted.`);
    refreshSite();
    return { ok: true, message: `${r.singular[0].toUpperCase()}${r.singular.slice(1)} deleted.` };
  });
}

/** One-click switches in the list view. */
export async function setFlag(key: string, id: string, flag: 'status' | 'is_active' | 'is_featured', on: boolean): Promise<Result> {
  return run(async () => {
    const r = resourceOrThrow(key);
    const allowed = flag === 'status' ? r.publishable : flag === 'is_active' ? r.activeField : key === 'projects';
    if (!allowed) throw new ActionError('This setting does not apply here.');
    const { supabase } = await authorise(r.roles);
    const patch: Values = { [flag]: flag === 'status' ? (on ? 'published' : 'draft') : z.boolean().parse(on) };
    if (flag === 'status' && on && (key === 'projects' || key === 'blogs')) {
      const { data } = await supabase.from(r.table).select('published_at').eq('id', uuid.parse(id)).maybeSingle();
      if (!data?.published_at) patch.published_at = new Date().toISOString();
    }
    const { data, error } = await supabase.from(r.table).update(patch).eq('id', uuid.parse(id)).select('id');
    check(error);
    if (!data?.length) throw new ActionError(`This ${r.singular} no longer exists.`);
    refreshSite();
    return { ok: true, message: flag === 'status' ? (on ? 'Published.' : 'Moved to drafts.') : 'Updated.' };
  });
}

export async function reorder(key: string, ids: string[]): Promise<Result> {
  return run(async () => {
    const r = resourceOrThrow(key);
    if (!r.ordered) throw new ActionError('This list has no manual order.');
    const { supabase } = await authorise(r.roles);
    const list = z.array(uuid).max(500).parse(ids);
    const results = await Promise.all(list.map((id, i) => supabase.from(r.table).update({ sort_order: i + 1 }).eq('id', id)));
    results.forEach((x) => check(x.error));
    refreshSite();
    return { ok: true, message: 'Order saved.' };
  });
}

export async function savePage(slug: PageSlug, values: Values): Promise<Result> {
  return run(async () => {
    const { supabase } = await authorise(ADMIN_ROLES);
    if (!Object.hasOwn(PAGE_SECTIONS, slug)) throw new ActionError('Unknown page.');
    const parsed = buildSchema(allFields({ sections: PAGE_SECTIONS[slug] })).safeParse(values);
    if (!parsed.success) return invalid(parsed.error);
    const { title, seo_title, seo_description, ...content } = parsed.data;
    const { data, error } = await supabase.from('pages').update({ title, seo_title, seo_description, content }).eq('slug', slug).select('id');
    check(error);
    if (!data?.length) throw new ActionError('This page is missing from the database. Run the seed file and try again.');
    refreshSite();
    return { ok: true, message: 'Page saved.' };
  });
}

export async function saveSettings(values: Values): Promise<Result> {
  return run(async () => {
    const { supabase } = await authorise(ADMIN_ROLES);
    const parsed = buildSchema(allFields({ sections: SETTINGS_SECTIONS })).safeParse(values);
    if (!parsed.success) return invalid(parsed.error);
    const { data, error } = await supabase.from('site_settings').update(parsed.data).eq('singleton', true).select('id');
    check(error);
    if (!data?.length) throw new ActionError('Settings are missing from the database. Run the seed file and try again.');
    refreshSite();
    return { ok: true, message: 'Settings saved.' };
  });
}
