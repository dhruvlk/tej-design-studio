import { Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Empty, Filters, PageHead, pageNumber, Pager, searchTerm } from '@/components/admin/page-bits';
import { ResourceTable, type Row } from '@/components/admin/resource-table';
import { getResource } from '@/lib/admin/resources';
import { ADMIN_ROLES, can, requireProfile } from '@/lib/auth';
import { createSessionClient } from '@/lib/supabase/server';

type Props = { params: Promise<{ resource: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
const SIZE = 20;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: getResource((await params).resource)?.title ?? 'Not found' };
}

export default async function ResourceList({ params, searchParams }: Props) {
  const r = getResource((await params).resource);
  if (!r) notFound();
  const profile = await requireProfile(r.roles);
  const search = await searchParams;
  const q = searchTerm(search.q);
  const status = r.publishable && (search.status === 'published' || search.status === 'draft') ? search.status : '';
  const page = pageNumber(search.page);

  const supabase = await createSessionClient();
  let query = supabase.from(r.table).select(r.select ?? '*', { count: 'exact' });
  if (q) query = query.ilike(r.titleField, `%${q}%`);
  if (status) query = query.eq('status', status);
  const newestFirst = r.key === 'blogs';
  query = r.ordered ? query.order('sort_order').order('created_at', { ascending: false }).limit(500) : query.order(newestFirst ? 'created_at' : r.titleField, { ascending: !newestFirst }).order('id').range((page - 1) * SIZE, page * SIZE - 1);
  const { data, error, count } = await query;
  if (error && error.code !== 'PGRST103') throw new Error(error.message);
  // Only what the table shows is sent to the browser, not whole articles.
  const shown = ['id', 'is_demo', r.titleField, r.imageField ?? 'id', ...r.columns.map((c) => c.name)];
  const rows = ((data ?? []) as unknown as Row[]).map((row) => Object.fromEntries(shown.map((name) => [name, row[name]])) as Row);
  const path = `/admin/${r.key}`;

  return (
    <div className="pb-10">
      <PageHead title={r.title} text={r.description}><Link href={`${path}/new`} className="inline-flex h-10 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-white hover:bg-accent-dark"><Plus className="size-4" />New {r.singular}</Link></PageHead>
      <Filters path={path} q={q} filter={status} placeholder={`Search ${r.title.toLowerCase()}`} options={r.publishable ? [{ value: '', label: 'All' }, { value: 'published', label: 'Published' }, { value: 'draft', label: 'Drafts' }] : undefined} />
      {rows.length ? <ResourceTable resource={r} rows={rows} canDelete={can(profile, ADMIN_ROLES)} canReorder={!!r.ordered && !q && !status} />
        : q || status ? <Empty title="No matches" text="Try another word or filter."><Link href={path} className="text-accent underline underline-offset-4">Clear filters</Link></Empty>
          : <Empty title={`No ${r.title.toLowerCase()} yet`} text={`Add the first ${r.singular} to see it on the website.`}><Link href={`${path}/new`} className="text-accent underline underline-offset-4">New {r.singular}</Link></Empty>}
      {!r.ordered && <Pager path={path} page={page} pages={Math.ceil((count ?? 0) / SIZE)} params={{ q, status }} />}
    </div>
  );
}
