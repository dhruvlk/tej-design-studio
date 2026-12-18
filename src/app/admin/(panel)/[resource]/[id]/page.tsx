import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { ContentForm } from '@/components/admin/content-form';
import { PageHead } from '@/components/admin/page-bits';
import { allFields, fromRow, type Values } from '@/lib/admin/fields';
import { loadOptions } from '@/lib/admin/queries';
import { getResource } from '@/lib/admin/resources';
import { ADMIN_ROLES, can, requireProfile } from '@/lib/auth';
import { createSessionClient } from '@/lib/supabase/server';

type Props = { params: Promise<{ resource: string; id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Edit ${getResource((await params).resource)?.singular ?? 'item'}` };
}

export default async function EditResource({ params }: Props) {
  const { resource, id } = await params;
  const r = getResource(resource);
  if (!r || !z.uuid().safeParse(id).success) notFound();
  const profile = await requireProfile(r.roles);
  const supabase = await createSessionClient();
  const { data, error } = await supabase.from(r.table).select('*').eq('id', id).maybeSingle<Values>();
  if (error) throw new Error(error.message);
  if (!data) notFound();

  const row = { ...data };
  if (r.key === 'projects') {
    const gallery = await supabase.from('project_images').select('url,alt_text,caption').eq('project_id', id).order('sort_order');
    if (gallery.error) throw new Error(gallery.error.message);
    row.images = gallery.data;
  }
  if (r.key === 'blogs') {
    const tags = await supabase.from('blog_post_tags').select('tag_id').eq('blog_id', id);
    if (tags.error) throw new Error(tags.error.message);
    row.tags = tags.data.map((t) => t.tag_id);
  }
  const status = r.publishable ? (data.status as 'draft' | 'published') : undefined;

  return (
    <>
      <PageHead title={String(data[r.titleField])} back={{ href: `/admin/${r.key}`, label: r.title }} />
      <ContentForm key={String(data.updated_at)} sections={r.sections} initial={fromRow(allFields(r), row)} options={await loadOptions(r.sections, id)}
        target={{ kind: 'resource', key: r.key, id, singular: r.singular, status, canDelete: can(profile, ADMIN_ROLES) }}
        viewHref={r.publicPath && status === 'published' ? `${r.publicPath}/${data.slug}` : undefined} previewHref={r.preview ? `/preview/${r.preview}/${id}` : undefined} />
    </>
  );
}
