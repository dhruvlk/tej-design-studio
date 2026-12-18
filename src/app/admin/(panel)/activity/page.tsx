import type { Metadata } from 'next';
import { Empty, PageHead, pageNumber, Pager } from '@/components/admin/page-bits';
import { requireProfile, SUPER_ROLES } from '@/lib/auth';
import { createSessionClient } from '@/lib/supabase/server';
import type { ActivityLog } from '@/lib/types';

export const metadata: Metadata = { title: 'Activity' };
const SIZE = 40;
const when = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireProfile(SUPER_ROLES);
  const page = pageNumber((await searchParams).page);
  const { data, error, count } = await (await createSessionClient()).from('activity_logs').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range((page - 1) * SIZE, page * SIZE - 1).returns<ActivityLog[]>();
  if (error && error.code !== 'PGRST103') throw new Error(error.message);
  return (
    <div className="pb-10">
      <PageHead title="Activity" text="Who changed what. Times are in UTC." />
      {data?.length ? (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {data.map((a) => <li key={a.id} className="grid gap-x-6 px-5 py-3 sm:grid-cols-[minmax(0,1fr)_14rem_11rem]"><span className="text-ink"><span className="capitalize">{a.action}</span> {a.entity.replaceAll('_', ' ')}{a.summary && `: ${a.summary}`}</span><span className="truncate text-slate-600">{a.actor_email || 'System'}</span><span className="text-slate-600">{when.format(new Date(a.created_at))}</span></li>)}
        </ul>
      ) : <Empty title="Nothing here yet" text="Changes made in this panel will be listed here." />}
      <Pager path="/admin/activity" page={page} pages={Math.ceil((count ?? 0) / SIZE)} params={{}} />
    </div>
  );
}
