import 'server-only';
import { cache } from 'react';
import { publicDb } from '@/lib/supabase/public';
import type { BlogCard, BlogCategory, BlogDetail, BlogTag, Category, NavItem, PageContentMap, PageRow, ProjectCard, ProjectDetail, Service, SiteSettings, TeamMember, Testimonial } from '@/lib/types';

export const PROJECT_CARD = 'id,title,slug,cover_image,cover_alt,is_featured,location,category:project_categories(name,slug)';
export const PROJECT_DETAIL = '*,category:project_categories(name,slug),images:project_images(id,url,alt_text,caption,sort_order)';
const BLOG_CARD = 'id,title,slug,excerpt,cover_image,cover_alt,author,published_at,category:blog_categories(name,slug)';
export const BLOG_DETAIL = '*,category:blog_categories(name,slug),links:blog_post_tags(tag:blog_tags(id,name,slug))';

/** Flattens the join rows returned by BLOG_DETAIL. */
export function toBlogDetail(row: unknown): BlogDetail {
  const { links, ...blog } = row as Omit<BlogDetail, 'tags'> & { links: { tag: BlogDetail['tags'][number] }[] };
  return { ...blog, tags: links.map((l) => l.tag) };
}
export const BLOG_PAGE_SIZE = 4;

/** Fail loudly: an outage should show the error page, not a blank site that then gets cached. */
function unwrap<T>({ data, error }: { data: unknown; error: { message: string } | null }): T {
  if (error) throw new Error(`Database request failed: ${error.message}`);
  return data as T;
}

export const getSettings = cache(async () => unwrap<SiteSettings>(await publicDb.from('site_settings').select('*').limit(1).single()));
export const getNavigation = cache(async () => unwrap<NavItem[]>(await publicDb.from('navigation').select('*').order('sort_order')));

export const getPage = cache(async <K extends keyof PageContentMap>(slug: K) => {
  const row = unwrap<PageRow<PageContentMap[K]> | null>(await publicDb.from('pages').select('*').eq('slug', slug).maybeSingle());
  return row ?? ({ slug, title: '', content: {}, seo_title: '', seo_description: '' } as unknown as PageRow<PageContentMap[K]>);
});

export const getProjects = cache(async () =>
  unwrap<ProjectCard[]>(await publicDb.from('projects').select(PROJECT_CARD).order('sort_order').order('completion_date', { ascending: false })),
);
export const getProject = cache(async (slug: string) => {
  const project = unwrap<ProjectDetail | null>(await publicDb.from('projects').select(PROJECT_DETAIL).eq('slug', slug).order('sort_order', { referencedTable: 'project_images' }).maybeSingle());
  return project;
});
export const getCategories = cache(async () => unwrap<Category[]>(await publicDb.from('project_categories').select('*').order('sort_order')));
export const getServices = cache(async () => unwrap<Service[]>(await publicDb.from('services').select('*').order('sort_order')));
export const getTestimonials = cache(async () => unwrap<Testimonial[]>(await publicDb.from('testimonials').select('*').order('sort_order')));
export const getTeam = cache(async () => unwrap<TeamMember[]>(await publicDb.from('team_members').select('*').order('sort_order')));

export const getRecentBlogs = cache(async (limit: number) =>
  unwrap<BlogCard[]>(await publicDb.from('blogs').select(BLOG_CARD).order('published_at', { ascending: false }).limit(limit)),
);
export const getAllBlogSlugs = cache(async () =>
  unwrap<{ id: string; slug: string; title: string; updated_at: string; published_at: string }[]>(await publicDb.from('blogs').select('id,slug,title,updated_at,published_at').order('published_at', { ascending: false })),
);
export const getBlog = cache(async (slug: string) => {
  const row = unwrap<object | null>(await publicDb.from('blogs').select(BLOG_DETAIL).eq('slug', slug).maybeSingle());
  return row && toBlogDetail(row);
});

export async function getRelatedBlogs(blog: BlogDetail) {
  const chosen = blog.related_ids.length ? unwrap<BlogCard[]>(await publicDb.from('blogs').select(BLOG_CARD).in('id', blog.related_ids)) : [];
  const ids = new Set([blog.id, ...chosen.map((b) => b.id)]);
  // Hand-picked articles first, then the most recent, so the row is always full.
  return [...chosen, ...(await getRecentBlogs(7)).filter((b) => !ids.has(b.id))].slice(0, 3);
}

export const getBlogCategories = cache(async () => unwrap<BlogCategory[]>(await publicDb.from('blog_categories').select('*').order('sort_order')));
export const getBlogTags = cache(async () => unwrap<BlogTag[]>(await publicDb.from('blog_tags').select('*').order('name')));

export async function searchBlogs({ page, category, tag, search }: { page: number; category?: string; tag?: string; search?: string }) {
  const from = (page - 1) * BLOG_PAGE_SIZE;
  let select = BLOG_CARD.replace('blog_categories(', category ? 'blog_categories!inner(' : 'blog_categories(');
  if (tag) select += ',links:blog_post_tags!inner(tag:blog_tags!inner(slug))';
  let query = publicDb.from('blogs').select(select, { count: 'exact' }).order('published_at', { ascending: false });
  if (category) query = query.eq('category.slug', category);
  if (tag) query = query.eq('links.tag.slug', tag);
  // Strip characters with meaning in PostgREST filters and LIKE patterns.
  const term = search?.replace(/[^\p{L}\p{N}\s-]/gu, ' ').trim().slice(0, 80);
  if (term) query = query.or(`title.ilike.%${term}%,excerpt.ilike.%${term}%`);
  const { data, error, count } = await query.range(from, from + BLOG_PAGE_SIZE - 1);
  // PGRST103: the requested page is past the end.
  if (error && error.code !== 'PGRST103') throw new Error(`Database request failed: ${error.message}`);
  return { posts: (data ?? []) as unknown as BlogCard[], pages: Math.max(1, Math.ceil((count ?? 0) / BLOG_PAGE_SIZE)) };
}
