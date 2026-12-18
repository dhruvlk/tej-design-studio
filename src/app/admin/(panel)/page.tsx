import { ArrowRight, ImageOff, Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { StatusBadge } from '@/components/admin/badges';
import { BarChart, ColumnChart } from '@/components/admin/charts';
import { PageHead } from '@/components/admin/page-bits';
import { ADMIN_ROLES, can, requireProfile } from '@/lib/auth';
import { createSessionClient } from '@/lib/supabase/server';
import type { Blog, Enquiry, Project } from '@/lib/types';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = { title: 'Dashboard' };

function Panel({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-base">{title}</h2>{href && <Link href={href} className="inline-flex items-center gap-1 text-sm text-accent hover:underline">View all<ArrowRight className="size-3.5" /><span className="sr-only"> {title.toLowerCase()}</span></Link>}</div>
      {children}
    </section>
  );
}

function Stat({ label, value, detail, href }: { label: string; value: number; detail: string; href: string }) {
  return <Link href={href} className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-accent"><span className="text-slate-600">{label}</span><span className="mt-1 block font-display text-4xl leading-12 font-bold tracking-[-0.04em] text-ink">{value}</span><span className="text-xs text-slate-600">{detail}</span></Link>;
}

function Recent({ items, empty }: { items: { id: string; href: string; title: string; note: string; image?: string | null; badge: React.ReactNode }[]; empty: string }) {
  if (!items.length) return <p className="py-6 text-slate-600">{empty}</p>;
  return (
    <ul className="divide-y divide-slate-200">
      {items.map((x) => (
        <li key={x.id}>
          <Link href={x.href} className="group flex items-center gap-3 py-3">
            {x.image !== undefined && <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-100">{x.image ? <Image src={x.image} alt="" fill sizes="44px" className="object-cover" /> : <ImageOff className="size-4" />}</span>}
            <span className="mr-auto min-w-0"><span className="block truncate font-medium text-ink group-hover:text-accent">{x.title}</span><span className="block truncate text-xs leading-5 text-slate-600">{x.note}</span></span>
            {x.badge}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const profile = await requireProfile();
  const { denied } = await searchParams;
  const admin = can(profile, ADMIN_ROLES);
  const supabase = await createSessionClient();
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 1)));
  const count = (table: string) => supabase.from(table).select('id', { count: 'exact', head: true });

  const [total, published, posts, livePosts, services, categories, live, projects, blogs, newEnquiries, allEnquiries, enquiries, dates] = await Promise.all([
    count('projects'), count('projects').eq('status', 'published'), count('blogs'), count('blogs').eq('status', 'published'), count('services').eq('is_active', true),
    supabase.from('project_categories').select('id,name').order('sort_order'),
    supabase.from('projects').select('category_id').eq('status', 'published').limit(1000),
    supabase.from('projects').select('id,title,location,cover_image,status,updated_at').order('updated_at', { ascending: false }).limit(5).returns<Project[]>(),
    supabase.from('blogs').select('id,title,cover_image,status,updated_at').order('updated_at', { ascending: false }).limit(5).returns<Blog[]>(),
    admin ? count('enquiries').eq('status', 'new') : null,
    admin ? count('enquiries') : null,
    admin ? supabase.from('enquiries').select('id,name,project_type,status,created_at').order('created_at', { ascending: false }).limit(5).returns<Enquiry[]>() : null,
    admin ? Promise.all(months.map((m) => count('enquiries').gte('created_at', m.toISOString()).lt('created_at', new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 1)).toISOString()))) : null,
  ]);
  const failed = [total, published, posts, livePosts, services, categories, live, projects, blogs, newEnquiries, allEnquiries, enquiries, ...(dates ?? [])].find((r) => r?.error);
  if (failed?.error) throw new Error(failed.error.message);

  const n = (r: { count: number | null } | null) => r?.count ?? 0;
  const perCategory = (categories.data ?? []).map((c) => ({ label: c.name as string, value: (live.data ?? []).filter((p) => p.category_id === c.id).length })).sort((a, b) => b.value - a.value);
  const quick = [['New project', '/admin/projects/new'], ['New post', '/admin/blogs/new'], ['Upload images', '/admin/media'], ...(admin ? [['Edit homepage', '/admin/pages/home']] : [])];

  return (
    <div className="pb-10">
      {denied && <p role="alert" className="mb-5 rounded-lg border border-amber-600/30 bg-amber-50 px-4 py-3 text-amber-900">Your role does not include that page. Ask a super admin if you need it.</p>}
      <PageHead title={`Hello, ${(profile.full_name || 'there').split(' ')[0]}`} text={formatDate(now.toISOString())} />
      <div className="mb-6 flex flex-wrap gap-2.5">{quick.map(([label, href]) => <Link key={href} href={href} className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-300 bg-white px-4 font-medium text-ink hover:border-accent hover:text-accent"><Plus className="size-4" />{label}</Link>)}</div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Projects" value={n(total)} detail={`${n(published)} published, ${n(total) - n(published)} draft`} href="/admin/projects" />
        <Stat label="Blog posts" value={n(posts)} detail={`${n(livePosts)} published, ${n(posts) - n(livePosts)} draft`} href="/admin/blogs" />
        {admin && <Stat label="New enquiries" value={n(newEnquiries)} detail={`${n(allEnquiries)} in total`} href="/admin/enquiries" />}
        <Stat label="Active services" value={n(services)} detail="Shown on the homepage" href="/admin/services" />
      </div>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        {dates && <Panel title="Enquiries in the last six months" href="/admin/enquiries"><div className="pt-3 pb-6"><ColumnChart unit="enquiries" data={months.map((m, i) => ({ label: new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' }).format(m), full: formatDate(m.toISOString(), 'month'), value: n(dates[i]) }))} /></div></Panel>}
        <Panel title="Published projects by category" href="/admin/categories">{perCategory.length ? <BarChart data={perCategory} unit="published projects" /> : <p className="py-6 text-slate-600">Add a category to see this chart.</p>}</Panel>
        {enquiries && <Panel title="Recent enquiries" href="/admin/enquiries"><Recent empty="Messages from the contact form will appear here." items={(enquiries.data ?? []).map((e) => ({ id: e.id, href: `/admin/enquiries/${e.id}`, title: e.name, note: [e.project_type, formatDate(e.created_at, 'short')].filter(Boolean).join(', '), badge: <StatusBadge status={e.status} /> }))} /></Panel>}
        <Panel title="Recently edited projects" href="/admin/projects"><Recent empty="No projects yet." items={(projects.data ?? []).map((p) => ({ id: p.id, href: `/admin/projects/${p.id}`, title: p.title, note: p.location, image: p.cover_image, badge: <StatusBadge status={p.status} /> }))} /></Panel>
        <Panel title="Recently edited posts" href="/admin/blogs"><Recent empty="No posts yet." items={(blogs.data ?? []).map((b) => ({ id: b.id, href: `/admin/blogs/${b.id}`, title: b.title, note: `Edited ${formatDate(b.updated_at, 'short')}`, image: b.cover_image, badge: <StatusBadge status={b.status} /> }))} /></Panel>
      </div>
    </div>
  );
}
