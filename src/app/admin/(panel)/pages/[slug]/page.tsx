import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContentForm } from '@/components/admin/content-form';
import { PageHead } from '@/components/admin/page-bits';
import { allFields, fromRow } from '@/lib/admin/fields';
import { PAGE_LABELS, PAGE_SECTIONS, type PageSlug } from '@/lib/admin/page-fields';
import { ADMIN_ROLES, requireProfile } from '@/lib/auth';
import { createSessionClient } from '@/lib/supabase/server';
import type { PageRow } from '@/lib/types';

export const metadata: Metadata = { title: 'Edit page' };

export default async function EditPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireProfile(ADMIN_ROLES);
  const { slug } = await params;
  if (!Object.hasOwn(PAGE_LABELS, slug)) notFound();
  const page = slug as PageSlug;
  const { data, error } = await (await createSessionClient()).from('pages').select('*').eq('slug', page).maybeSingle<PageRow>();
  if (error) throw new Error(error.message);
  if (!data) notFound();
  const sections = PAGE_SECTIONS[page];
  const initial = fromRow(allFields({ sections }), { ...data.content, title: data.title, seo_title: data.seo_title, seo_description: data.seo_description });
  return (
    <>
      <PageHead title={PAGE_LABELS[page].title} back={{ href: '/admin/pages', label: 'Pages' }} />
      <ContentForm key={data.updated_at} sections={sections} initial={initial} target={{ kind: 'page', slug: page }} viewHref={PAGE_LABELS[page].path} />
    </>
  );
}
