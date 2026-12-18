import type { MetadataRoute } from 'next';
import { getAllBlogSlugs } from '@/lib/data';
import { SITE_URL } from '@/lib/env';
import { publicDb } from '@/lib/supabase/public';

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ data: projects }, blogs] = await Promise.all([publicDb.from('projects').select('slug,updated_at'), getAllBlogSlugs()]);
  return [
    ...['', '/about', '/projects', '/blog', '/contact'].map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: 'weekly' as const, priority: p ? 0.8 : 1 })),
    ...(projects ?? []).map((p) => ({ url: `${SITE_URL}/projects/${p.slug}`, lastModified: p.updated_at, priority: 0.7 })),
    ...blogs.map((b) => ({ url: `${SITE_URL}/blog/${b.slug}`, lastModified: b.updated_at, priority: 0.6 })),
  ];
}
