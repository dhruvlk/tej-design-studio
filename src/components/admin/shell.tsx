'use client';

import { Building2, DraftingCompass, ExternalLink, FileText, Hash, History, Images, Inbox, Layers, LayoutDashboard, LogOut, Menu, Newspaper, Quote, Route, Settings, ShieldCheck, Tags, Users, X, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { signOut } from '@/lib/admin/people-actions';
import type { Role } from '@/lib/types';
import { cn } from '@/lib/utils';

type Item = { href: string; label: string; icon: LucideIcon };
const GROUPS: { title?: string; roles?: Role[]; items: Item[] }[] = [
  { items: [{ href: '/admin', label: 'Dashboard', icon: LayoutDashboard }] },
  { roles: ['super_admin', 'admin'], items: [{ href: '/admin/enquiries', label: 'Enquiries', icon: Inbox }] },
  { title: 'Portfolio', items: [{ href: '/admin/projects', label: 'Projects', icon: Building2 }, { href: '/admin/categories', label: 'Categories', icon: Layers }] },
  { title: 'Journal', items: [{ href: '/admin/blogs', label: 'Posts', icon: Newspaper }, { href: '/admin/blog-categories', label: 'Post categories', icon: Tags }, { href: '/admin/blog-tags', label: 'Tags', icon: Hash }] },
  { title: 'Studio', items: [{ href: '/admin/services', label: 'Services', icon: DraftingCompass }, { href: '/admin/testimonials', label: 'Testimonials', icon: Quote }, { href: '/admin/team', label: 'Team', icon: Users }, { href: '/admin/media', label: 'Media', icon: Images }] },
  { title: 'Website', roles: ['super_admin', 'admin'], items: [{ href: '/admin/pages', label: 'Pages', icon: FileText }, { href: '/admin/navigation', label: 'Navigation', icon: Route }, { href: '/admin/settings', label: 'Settings', icon: Settings }] },
  { title: 'Access', roles: ['super_admin'], items: [{ href: '/admin/users', label: 'Users', icon: ShieldCheck }, { href: '/admin/activity', label: 'Activity', icon: History }] },
];

export function Shell({ brand, name, roleLabel, role, newEnquiries, children }: { brand: string; name: string; roleLabel: string; role: Role; newEnquiries: number; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(path);
  if (seen !== path) { setSeen(path); setOpen(false); }

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', close);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', close); document.body.style.overflow = ''; };
  }, [open]);

  const current = (href: string) => (href === '/admin' ? path === href : path === href || path.startsWith(`${href}/`));
  return (
    <div className="min-h-dvh bg-slate-50 text-sm lg:pl-60">
      <div className="sticky top-0 z-30 flex h-14 items-center gap-3 bg-night px-4 text-white lg:hidden">
        <button type="button" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)} className="-ml-2 p-2"><Menu className="size-5" /></button>
        <span className="font-display text-lg font-bold tracking-[-0.04em]">{brand}</span>
      </div>
      {open && <div aria-hidden onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-black/50 lg:hidden" />}
      <aside className={cn('fixed inset-y-0 left-0 z-50 flex w-60 flex-col bg-night text-white/75 transition-[translate,visibility] duration-300 lg:visible lg:translate-x-0', open ? 'visible translate-x-0' : 'invisible -translate-x-full')}>
        <div className="flex items-center justify-between px-5 pt-5 pb-4">
          <Link href="/admin" className="font-display text-2xl font-bold tracking-[-0.05em] text-white">{brand}</Link>
          <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="p-2 lg:hidden"><X className="size-5" /></button>
        </div>
        <nav aria-label="Admin" className="flex-1 space-y-4 overflow-y-auto px-3 pb-4">
          {GROUPS.filter((g) => !g.roles || g.roles.includes(role)).map((g, i) => (
            <div key={g.title ?? i}>
              {g.title && <p className="px-2 pb-1 text-xs text-white/55">{g.title}</p>}
              {g.items.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} aria-current={current(href) ? 'page' : undefined} className={cn('flex h-9 items-center gap-3 rounded-md px-2 transition-colors', current(href) ? 'bg-accent text-white' : 'hover:bg-white/8 hover:text-white')}>
                  <Icon className="size-4" strokeWidth={1.75} />{label}
                  {href === '/admin/enquiries' && newEnquiries > 0 && <span className="ml-auto rounded-full bg-white px-2 text-xs leading-5 font-medium text-ink">{newEnquiries}<span className="sr-only"> new</span></span>}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-white/12 p-3">
          <a href="/" target="_blank" className="flex h-9 items-center gap-3 rounded-md px-2 hover:bg-white/8 hover:text-white"><ExternalLink className="size-4" strokeWidth={1.75} />Open website</a>
          <div className="mt-2 flex items-center gap-2 px-2">
            <Link href="/admin/account" className="mr-auto min-w-0 hover:text-white"><span className="block truncate font-medium text-white">{name}</span><span className="block text-xs leading-5">{roleLabel}</span></Link>
            <form action={signOut}><button type="submit" aria-label="Sign out" title="Sign out" className="rounded-md p-2 hover:bg-white/8 hover:text-white"><LogOut className="size-4" /></button></form>
          </div>
        </div>
      </aside>
      <main className="mx-auto max-w-[1280px] px-4 pt-6 sm:px-8 sm:pt-8">{children}</main>
    </div>
  );
}
