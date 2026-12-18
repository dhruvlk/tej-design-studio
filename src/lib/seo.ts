import 'server-only';
import type { Metadata } from 'next';
import { getSettings } from '@/lib/data';
import { SITE_URL } from '@/lib/env';

type Input = { title?: string; description?: string; path: string; image?: string | null; type?: 'website' | 'article'; publishedTime?: string | null };

export async function buildMetadata({ title, description, path, image, type = 'website', publishedTime }: Input): Promise<Metadata> {
  const s = await getSettings();
  const text = description || s.seo_description;
  const picture = image || s.seo_image;
  const full = title ? `${title} | ${s.studio_name}` : s.seo_title || s.studio_name;
  return {
    title: { absolute: full },
    description: text,
    alternates: { canonical: path },
    openGraph: { title: full, description: text, url: path, siteName: s.studio_name, type, images: picture ? [picture] : undefined, ...(type === 'article' && publishedTime ? { publishedTime } : {}) },
    twitter: { card: 'summary_large_image', title: full, description: text, images: picture ? [picture] : undefined },
  };
}

export const absolute = (path: string) => (path.startsWith('http') ? path : `${SITE_URL}${path}`);
/** Serialise JSON-LD so content can never close the script tag. */
export const jsonLd = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');
