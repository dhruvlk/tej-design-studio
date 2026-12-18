import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContentForm } from '@/components/admin/content-form';
import { PageHead } from '@/components/admin/page-bits';
import { allFields, emptyValues } from '@/lib/admin/fields';
import { loadOptions } from '@/lib/admin/queries';
import { getResource } from '@/lib/admin/resources';
import { requireProfile } from '@/lib/auth';
import { createSessionClient } from '@/lib/supabase/server';

type Props = { params: Promise<{ resource: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `New ${getResource((await params).resource)?.singular ?? 'item'}` };
}

export default async function NewResource({ params }: Props) {
  const r = getResource((await params).resource);
  if (!r) notFound();
  await requireProfile(r.roles);
  const values = emptyValues(allFields(r));
  if (r.ordered) {
    // New items go to the end of the list.
    const { data } = await (await createSessionClient()).from(r.table).select('sort_order').order('sort_order', { ascending: false }).limit(1);
    values.sort_order = ((data?.[0]?.sort_order as number | undefined) ?? 0) + 1;
  }
  return (
    <>
      <PageHead title={`New ${r.singular}`} back={{ href: `/admin/${r.key}`, label: r.title }} />
      <ContentForm sections={r.sections} initial={values} options={await loadOptions(r.sections)} target={{ kind: 'resource', key: r.key, id: null, singular: r.singular, status: r.publishable ? 'draft' : undefined }} />
    </>
  );
}
