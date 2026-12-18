import type { Metadata } from 'next';
import Link from 'next/link';
import { DemoBadge, ENQUIRY_STATUS, StatusBadge } from '@/components/admin/badges';
import { Empty, Filters, PageHead, pageNumber, Pager, searchTerm } from '@/components/admin/page-bits';
import { ADMIN_ROLES, requireProfile } from '@/lib/auth';
import { createSessionClient } from '@/lib/supabase/server';
import type { Enquiry, EnquiryStatus } from '@/lib/types';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = { title: 'Enquiries' };
const SIZE = 20;

export default async function Enquiries({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireProfile(ADMIN_ROLES);
  const search = await searchParams;
  const q = searchTerm(search.q);
  const status = typeof search.status === 'string' && Object.hasOwn(ENQUIRY_STATUS, search.status) ? (search.status as EnquiryStatus) : '';
  const page = pageNumber(search.page);
  const supabase = await createSessionClient();
  let query = supabase.from('enquiries').select('*', { count: 'exact' }).order('created_at', { ascending: false });
  if (status) query = query.eq('status', status);
  if (q) query = query.or(['name', 'email', 'phone', 'project_type', 'message'].map((c) => `${c}.ilike."%${q}%"`).join(','));
  const [{ data, count, error }, ...counts] = await Promise.all([
    query.range((page - 1) * SIZE, page * SIZE - 1),
    ...Object.keys(ENQUIRY_STATUS).map((s) => supabase.from('enquiries').select('id', { count: 'exact', head: true }).eq('status', s)),
  ]);
  if (error && error.code !== 'PGRST103') throw new Error(error.message);
  const rows = (data ?? []) as Enquiry[];

  return (
    <div className="pb-10">
      <PageHead title="Enquiries" text="Messages sent through the contact form." />
      <Filters path="/admin/enquiries" q={q} filter={status} placeholder="Search enquiries" options={[{ value: '', label: 'All' }, ...Object.entries(ENQUIRY_STATUS).map(([value, label], i) => ({ value, label, count: counts[i].count ?? 0 }))]} />
      {rows.length ? (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {rows.map((e) => (
            <li key={e.id}>
              <Link href={`/admin/enquiries/${e.id}`} className="grid gap-x-6 gap-y-1 px-5 py-4 hover:bg-slate-50 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] md:items-center">
                <span className="min-w-0"><span className="flex items-center gap-2"><span className="truncate font-medium text-ink">{e.name}</span>{e.is_demo && <DemoBadge />}</span><span className="block truncate text-xs leading-5 text-slate-600">{e.email}</span></span>
                <span className="min-w-0"><span className="block text-ink">{[e.project_type, e.budget_range].filter(Boolean).join(', ') || 'General enquiry'}</span><span className="block truncate text-slate-600">{e.message}</span></span>
                <span className="flex items-center gap-3 md:justify-end"><span className="whitespace-nowrap text-slate-600">{formatDate(e.created_at, 'short')}</span><StatusBadge status={e.status} /></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : q || status ? <Empty title="No matches" text="Try another word or status."><Link href="/admin/enquiries" className="text-accent underline underline-offset-4">Clear filters</Link></Empty> : <Empty title="No enquiries yet" text="Messages from the contact form will appear here." />}
      <Pager path="/admin/enquiries" page={page} pages={Math.ceil((count ?? 0) / SIZE)} params={{ q, status }} />
    </div>
  );
}
