'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { check, run, type Result } from '@/lib/admin/result';
import { ActionError, ADMIN_ROLES, authorise } from '@/lib/auth';
import type { Media } from '@/lib/types';

const PAGE = 36;

export async function listMedia({ search = '', page = 1 }: { search?: string; page?: number }): Promise<Result<{ items: Media[]; total: number; pageSize: number }>> {
  return run(async () => {
    const { supabase } = await authorise();
    const from = (Math.max(1, Math.trunc(page)) - 1) * PAGE;
    let query = supabase.from('media').select('*', { count: 'exact' }).order('created_at', { ascending: false }).order('file_name');
    const term = search.replace(/[^\p{L}\p{N}\s-]/gu, ' ').trim().slice(0, 80);
    if (term) query = query.or(`file_name.ilike.%${term}%,alt_text.ilike.%${term}%`);
    const { data, error, count } = await query.range(from, from + PAGE - 1);
    if (error?.code !== 'PGRST103') check(error);
    return { ok: true, data: { items: (data ?? []) as Media[], total: count ?? 0, pageSize: PAGE } };
  });
}

/** The real type, read from the first bytes rather than the file name. */
function sniff(b: Uint8Array) {
  const ascii = String.fromCharCode(...b.slice(0, 16));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (ascii.startsWith('\x89PNG')) return 'image/png';
  if (ascii.startsWith('GIF8')) return 'image/gif';
  if (ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP') return 'image/webp';
  if (/^ftyp(avif|avis|mif1)/.test(ascii.slice(4))) return 'image/avif';
  return null;
}

const upload = z.object({
  path: z.string().regex(/^uploads\/\d{4}\/[a-z0-9-]+\.(jpg|png|webp|avif|gif)$/),
  file_name: z.string().trim().min(1).max(200),
  alt_text: z.string().trim().max(300),
  size_bytes: z.number().int().positive().max(10 * 1024 * 1024),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
});

/** Called after the browser has uploaded to Storage: checks the stored file, then adds it to the library. */
export async function registerMedia(input: z.infer<typeof upload>): Promise<Result<Media>> {
  return run(async () => {
    const { supabase, profile } = await authorise();
    const parsed = upload.safeParse(input);
    if (!parsed.success) throw new ActionError('That upload was not valid.');
    const { path, ...meta } = parsed.data;
    const url = supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
    const response = await fetch(url, { headers: { Range: 'bytes=0-31' }, cache: 'no-store' });
    const head = response.ok && response.body ? (await response.body.getReader().read()).value : undefined;
    const mime = head ? sniff(head) : null;
    if (!mime) {
      await supabase.storage.from('media').remove([path]);
      throw new ActionError('That file is not a valid image.');
    }
    const { data, error } = await supabase.from('media').insert({ ...meta, url, storage_path: path, mime_type: mime, uploaded_by: profile.id }).select('*').single();
    check(error);
    revalidatePath('/admin/media');
    return { ok: true, data: data as Media };
  });
}

export async function updateAlt(id: string, alt: string): Promise<Result> {
  return run(async () => {
    const { supabase } = await authorise();
    check((await supabase.from('media').update({ alt_text: z.string().trim().max(300).parse(alt) }).eq('id', z.uuid().parse(id))).error);
    revalidatePath('/admin/media');
    return { ok: true, message: 'Description saved.' };
  });
}

const USES: [table: string, column: string, label: string, title: string][] = [
  ['projects', 'cover_image', 'project', 'title'], ['blogs', 'cover_image', 'post', 'title'], ['services', 'image_url', 'service', 'title'], ['project_categories', 'image_url', 'category', 'name'],
  ['testimonials', 'photo_url', 'testimonial', 'client_name'], ['team_members', 'photo_url', 'team member', 'name'], ['site_settings', 'logo_url', 'settings', 'studio_name'], ['site_settings', 'favicon_url', 'settings', 'studio_name'], ['site_settings', 'seo_image', 'settings', 'studio_name'],
];

export async function deleteMedia(id: string): Promise<Result> {
  return run(async () => {
    const { supabase } = await authorise(ADMIN_ROLES);
    const { data: item, error } = await supabase.from('media').select('*').eq('id', z.uuid().parse(id)).maybeSingle<Media>();
    check(error);
    if (!item) throw new ActionError('This image was already deleted.');

    const [direct, gallery, projects, blogs, pages] = await Promise.all([
      Promise.all(USES.map(([table, column, label, title]) => supabase.from(table).select(title).eq(column, item.url).limit(3).then(({ data, error: e }) => { check(e); return (data ?? []).map((row) => `${label} “${(row as unknown as Record<string, string>)[title]}”`); }))),
      supabase.from('project_images').select('project:projects(title)').eq('url', item.url).limit(3),
      supabase.from('projects').select('title,content').like('content', '%<img%'),
      supabase.from('blogs').select('title,content').like('content', '%<img%'),
      supabase.from('pages').select('title,content'),
    ]);
    [gallery, projects, blogs, pages].forEach((r) => check(r.error));
    const used = [
      ...direct.flat(),
      ...(gallery.data ?? []).map((g) => `project “${(g.project as unknown as { title: string }).title}”`),
      ...[...(projects.data ?? []), ...(blogs.data ?? [])].filter((x) => x.content.includes(item.url)).map((x) => `“${x.title}”`),
      ...(pages.data ?? []).filter((p) => JSON.stringify(p.content).includes(`"${item.url}"`)).map((p) => `page “${p.title}”`),
    ];
    if (used.length) throw new ActionError(`Still in use by ${[...new Set(used)].slice(0, 3).join(', ')}. Replace it there first.`);

    if (item.storage_path) {
      const { error: removal } = await supabase.storage.from('media').remove([item.storage_path]);
      if (removal) throw new Error(removal.message);
    }
    check((await supabase.from('media').delete().eq('id', item.id)).error);
    revalidatePath('/admin/media');
    return { ok: true, message: 'Image deleted.' };
  });
}
