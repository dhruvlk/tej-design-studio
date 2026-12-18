import { Mail, Phone } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { DemoBadge } from '@/components/admin/badges';
import { EnquiryActions, NoteForm } from '@/components/admin/enquiry-tools';
import { PageHead } from '@/components/admin/page-bits';
import { ADMIN_ROLES, requireProfile } from '@/lib/auth';
import { createSessionClient } from '@/lib/supabase/server';
import type { Enquiry, EnquiryNote } from '@/lib/types';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = { title: 'Enquiry' };
const card = 'rounded-xl border border-slate-200 bg-white p-5 sm:p-6';

export default async function EnquiryDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireProfile(ADMIN_ROLES);
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const supabase = await createSessionClient();
  const [{ data: e, error }, notes] = await Promise.all([
    supabase.from('enquiries').select('*').eq('id', id).maybeSingle<Enquiry>(),
    supabase.from('enquiry_notes').select('*').eq('enquiry_id', id).order('created_at', { ascending: false }).returns<EnquiryNote[]>(),
  ]);
  if (error || notes.error) throw new Error((error ?? notes.error)!.message);
  if (!e) notFound();
  const facts = [['Project type', e.project_type], ['Budget', e.budget_range], ['Received', formatDate(e.created_at)]].filter(([, v]) => v);

  return (
    <div className="pb-10">
      <PageHead title={e.name} back={{ href: '/admin/enquiries', label: 'Enquiries' }}>{e.is_demo && <DemoBadge />}</PageHead>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <section className={card}><h2 className="mb-3 text-base">Message</h2><p className="text-base leading-7 break-words whitespace-pre-wrap text-ink">{e.message}</p></section>
          <section className={card}>
            <h2 className="text-base">Internal notes</h2><p className="mb-4 text-slate-600">Only admins can see these.</p>
            <NoteForm id={e.id} />
            {notes.data!.length > 0 && <ul className="mt-6 space-y-4 border-t border-slate-200 pt-5">{notes.data!.map((n) => <li key={n.id}><p className="text-xs text-slate-600">{n.author_name}, {formatDate(n.created_at)}</p><p className="leading-6 break-words whitespace-pre-wrap text-ink">{n.note}</p></li>)}</ul>}
          </section>
        </div>
        <div className="min-w-0 space-y-6">
          <section className={card}><h2 className="mb-4 text-base">Progress</h2><EnquiryActions id={e.id} name={e.name} status={e.status} /></section>
          <section className={card}>
            <h2 className="mb-4 text-base">Contact</h2>
            <a href={`mailto:${e.email}?subject=${encodeURIComponent('Your enquiry')}`} className="flex items-center gap-2.5 break-all text-accent hover:underline"><Mail className="size-4 shrink-0" />{e.email}</a>
            {e.phone && <a href={`tel:${e.phone.replace(/[^\d+]/g, '')}`} className="mt-2 flex items-center gap-2.5 text-accent hover:underline"><Phone className="size-4 shrink-0" />{e.phone}</a>}
            <dl className="mt-5 space-y-3 border-t border-slate-200 pt-4">{facts.map(([k, v]) => <div key={k}><dt className="text-xs text-slate-600">{k}</dt><dd className="text-ink">{v}</dd></div>)}</dl>
          </section>
        </div>
      </div>
    </div>
  );
}
