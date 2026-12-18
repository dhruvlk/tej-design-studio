import { ArrowLeft, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export function PageHead({ title, text, back, children }: { title: string; text?: string; back?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end gap-4">
      <div className="mr-auto min-w-0">
        {back && <Link href={back.href} className="mb-2 inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-accent"><ArrowLeft className="size-4" />{back.label}</Link>}
        <h1 className="text-2xl leading-9 tracking-[-0.03em] break-words">{title}</h1>
        {text && <p className="text-sm leading-6 text-slate-600">{text}</p>}
      </div>
      {children}
    </header>
  );
}

export function Empty({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center"><h2 className="text-lg">{title}</h2><p className="mx-auto mt-1 mb-5 max-w-md text-sm leading-6 text-slate-600">{text}</p>{children}</div>;
}

const href = (path: string, params: Record<string, string | undefined>) => {
  const query = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1])).toString();
  return query ? `${path}?${query}` : path;
};

/** Search box and filter tabs that work through the URL, so results can be bookmarked. */
export function Filters({ path, q, filter, options, placeholder }: { path: string; q: string; filter?: string; options?: { value: string; label: string; count?: number }[]; placeholder: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      {options && (
        <nav aria-label="Filter" className="-mx-1 flex max-w-full gap-1 overflow-x-auto p-1">
          {options.map((o) => <Link key={o.value} href={href(path, { q, status: o.value })} aria-current={(filter ?? '') === o.value ? 'true' : undefined} className={cn('rounded-md px-3 py-1 text-sm whitespace-nowrap transition-colors', (filter ?? '') === o.value ? 'bg-ink text-white' : 'text-slate-700 hover:bg-slate-200')}>{o.label}{o.count !== undefined && <span className="ml-1.5 opacity-70">{o.count}</span>}</Link>)}
        </nav>
      )}
      <form action={path} role="search" className="relative w-full sm:ml-auto sm:w-72">
        {filter && <input type="hidden" name="status" value={filter} />}
        <Search className="pointer-events-none absolute top-3 left-3 size-4 text-slate-500" />
        <input type="search" name="q" defaultValue={q} aria-label={placeholder} placeholder={placeholder} className="h-10 w-full rounded-md border border-slate-300 bg-white pr-3 pl-9 text-sm text-ink outline-none placeholder:text-slate-500 focus:border-accent focus:ring-3 focus:ring-accent/15" />
      </form>
    </div>
  );
}

export function Pager({ path, page, pages, params }: { path: string; page: number; pages: number; params: Record<string, string | undefined> }) {
  if (pages < 2) return null;
  const link = 'inline-flex size-10 items-center justify-center rounded-md border border-slate-300 bg-white hover:bg-slate-50';
  return (
    <nav aria-label="Pages" className="mt-5 flex items-center justify-end gap-3 text-sm">
      <span>Page {page} of {pages}</span>
      {page > 1 && <Link aria-label="Previous page" href={href(path, { ...params, page: String(page - 1) })} className={link}><ChevronLeft className="size-4" /></Link>}
      {page < pages && <Link aria-label="Next page" href={href(path, { ...params, page: String(page + 1) })} className={link}><ChevronRight className="size-4" /></Link>}
    </nav>
  );
}

/** Letters, digits, spaces and a few safe marks: anything else has meaning in a PostgREST filter. */
export const searchTerm = (value: string | string[] | undefined) => (typeof value === 'string' ? value : '').replace(/[^\p{L}\p{N}\s@.-]/gu, ' ').trim().slice(0, 80);
export const pageNumber = (value: string | string[] | undefined) => Math.min(9999, Math.max(1, Math.trunc(Number(value)) || 1));
