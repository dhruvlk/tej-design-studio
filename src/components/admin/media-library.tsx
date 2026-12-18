'use client';

import { Copy, Search, Trash2, X } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { DemoBadge } from '@/components/admin/badges';
import { UploadButton } from '@/components/admin/media-picker';
import { Empty, PageHead } from '@/components/admin/page-bits';
import { Button, ConfirmButton, inputClass, useAction } from '@/components/admin/ui';
import { deleteMedia, listMedia, updateAlt } from '@/lib/admin/media-actions';
import type { Media } from '@/lib/types';
import { formatBytes, formatDate } from '@/lib/utils';

type Page = { items: Media[]; total: number; pageSize: number };

export function MediaLibrary({ initial, canDelete }: { initial: Page; canDelete: boolean }) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [source, setSource] = useState(initial);
  const [term, setTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<Media | null>(null);
  if (source !== initial) { setSource(initial); if (!term) setData(initial); }
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const load = async (search: string, page = 1) => {
    setLoading(true);
    const result = await listMedia({ search, page }).catch(() => null);
    setLoading(false);
    if (!result?.ok) return void toast.error(result?.message ?? 'The library could not be loaded.');
    setData((d) => (page === 1 ? result.data! : { ...result.data!, items: [...d.items, ...result.data!.items] }));
  };
  const search = (value: string) => {
    setTerm(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => load(value), 300);
  };

  return (
    <div className="pb-10">
      <PageHead title="Media" text={`${data.total} ${data.total === 1 ? 'image' : 'images'}. JPG, PNG, WebP, AVIF or GIF, up to 10 MB each.`}><UploadButton onDone={() => { setTerm(''); void load(''); router.refresh(); }} /></PageHead>
      <label className="relative mb-5 block sm:w-80"><span className="sr-only">Search images</span><Search className="absolute top-3 left-3 size-4 text-slate-500" /><input type="search" value={term} onChange={(e) => search(e.target.value)} placeholder="Search by name or description" className={`${inputClass} pl-9`} /></label>
      {data.items.length ? (
        <ul aria-busy={loading} className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {data.items.map((m) => (
            <li key={m.id}>
              <button type="button" onClick={() => setOpen(m)} className="group block w-full text-left">
                <span className="relative block aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-100 group-hover:border-accent"><Image src={m.url} alt={m.alt_text || m.file_name} fill sizes="(min-width: 1280px) 190px, 45vw" className="object-cover" /></span>
                <span className="mt-1.5 block truncate text-ink">{m.file_name}</span>
                <span className="block text-xs text-slate-600">{formatBytes(m.size_bytes)}, {formatDate(m.created_at, 'short')}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : <Empty title={term ? 'No matches' : 'No images yet'} text={term ? 'Try another word.' : 'Upload the first image to use it across the website.'} />}
      {data.items.length < data.total && <div className="mt-8 text-center"><Button pending={loading} onClick={() => load(term, Math.ceil(data.items.length / data.pageSize) + 1)}>Show more</Button></div>}
      {open && <Details key={open.id} item={open} canDelete={canDelete} onClose={() => setOpen(null)} onSaved={(alt) => setData((d) => ({ ...d, items: d.items.map((x) => (x.id === open.id ? { ...x, alt_text: alt } : x)) }))} onDeleted={() => { setData((d) => ({ ...d, total: d.total - 1, items: d.items.filter((x) => x.id !== open.id) })); setOpen(null); }} />}
    </div>
  );
}

function Details({ item: m, canDelete, onClose, onSaved, onDeleted }: { item: Media; canDelete: boolean; onClose: () => void; onSaved: (alt: string) => void; onDeleted: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [alt, setAlt] = useState(m.alt_text);
  const { pending, act } = useAction();
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);
  const copy = async () => {
    const url = new URL(m.url, window.location.origin).href;
    await navigator.clipboard.writeText(url).then(() => toast.success('Address copied.'), () => toast.error('The address could not be copied.'));
  };
  const facts = [['Type', m.mime_type.replace('image/', '').toUpperCase()], ['File size', formatBytes(m.size_bytes)], ['Dimensions', m.width && m.height ? `${m.width} × ${m.height}` : '–'], ['Uploaded', formatDate(m.created_at)]];
  return (
    // Close events from the nested confirmation dialog must not close this one.
    <dialog ref={dialog} aria-label={m.file_name} onClose={(e) => e.target === e.currentTarget && onClose()} className="m-auto max-h-[92dvh] w-[min(960px,94vw)] overflow-y-auto rounded-xl bg-white p-0 text-sm shadow-2xl backdrop:bg-black/50">
      <div className="grid md:grid-cols-[minmax(0,1fr)_340px]">
        <div className="relative min-h-72 bg-slate-100 md:min-h-[520px]"><Image src={m.url} alt={m.alt_text || m.file_name} fill sizes="620px" className="object-contain" /></div>
        <div className="space-y-5 p-6">
          <div className="flex items-start gap-3"><h2 className="mr-auto text-base break-all">{m.file_name}</h2><button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className="-mt-1 -mr-2 rounded p-2 hover:bg-slate-100"><X className="size-5" /></button></div>
          {m.is_demo && <DemoBadge />}
          <dl className="grid grid-cols-2 gap-3">{facts.map(([k, v]) => <div key={k}><dt className="text-xs text-slate-600">{k}</dt><dd className="text-ink">{v}</dd></div>)}</dl>
          <form onSubmit={(e) => { e.preventDefault(); act(() => updateAlt(m.id, alt), () => onSaved(alt)); }}>
            <label htmlFor="alt" className="mb-1.5 block font-medium text-ink">Description</label>
            <textarea id="alt" rows={3} maxLength={300} value={alt} onChange={(e) => setAlt(e.target.value)} className={`${inputClass} h-auto py-2`} />
            <p className="mt-1 mb-3 text-xs leading-5 text-slate-600">Suggested as the alt text wherever the image is added.</p>
            <Button type="submit" tone="primary" pending={pending} disabled={alt === m.alt_text}>Save description</Button>
          </form>
          <div className="flex flex-wrap gap-2.5 border-t border-slate-200 pt-5">
            <Button onClick={copy}><Copy className="size-4" />Copy address</Button>
            {canDelete && <ConfirmButton title="Delete this image?" text="Images that are used on the website are protected. Unused images are removed for good." action={() => deleteMedia(m.id)} onSuccess={onDeleted} className="inline-flex h-10 items-center gap-2 px-2 text-red-700 hover:underline"><Trash2 className="size-4" />Delete</ConfirmButton>}
          </div>
        </div>
      </div>
    </dialog>
  );
}
