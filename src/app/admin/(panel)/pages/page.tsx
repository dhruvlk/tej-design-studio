import { ChevronRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHead } from '@/components/admin/page-bits';
import { PAGE_LABELS } from '@/lib/admin/page-fields';
import { ADMIN_ROLES, requireProfile } from '@/lib/auth';

export const metadata: Metadata = { title: 'Pages' };

export default async function PagesList() {
  await requireProfile(ADMIN_ROLES);
  return (
    <div className="pb-10">
      <PageHead title="Pages" text="Headings, text and images on each page of the website." />
      <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {Object.entries(PAGE_LABELS).map(([slug, p]) => <li key={slug}><Link href={`/admin/pages/${slug}`} className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50"><span className="mr-auto"><span className="block font-medium text-ink">{p.title}</span><span className="text-slate-600">{p.text}</span></span><ChevronRight className="size-4 shrink-0" /></Link></li>)}
      </ul>
    </div>
  );
}
