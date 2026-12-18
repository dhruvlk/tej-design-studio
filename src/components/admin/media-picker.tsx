'use client';

import { ImagePlus, LoaderCircle, Search, Upload, X } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button, inputClass } from '@/components/admin/ui';
import { listMedia, registerMedia } from '@/lib/admin/media-actions';
import { browserDb } from '@/lib/supabase/browser';
import type { Media } from '@/lib/types';
import { cn, slugify } from '@/lib/utils';

const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif', 'image/gif': 'gif' };
const MAX = 10 * 1024 * 1024;

const fail = (message: string) => {
  toast.error(message);
  return null;
};

async function uploadOne(file: File): Promise<Media | null> {
  const ext = TYPES[file.type];
  if (!ext) return fail(`${file.name}: use a JPG, PNG, WebP, AVIF or GIF image.`);
  if (file.size > MAX) return fail(`${file.name} is larger than 10 MB.`);
  const base = file.name.replace(/\.[^.]+$/, '');
  const size = await createImageBitmap(file).then((b) => ({ width: b.width, height: b.height }), () => null);
  if (!size) return fail(`${file.name} could not be read as an image.`);
  const path = `uploads/${new Date().getFullYear()}/${slugify(base).slice(0, 60) || 'image'}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const { error } = await browserDb().storage.from('media').upload(path, file, { contentType: file.type, cacheControl: '31536000' });
  if (error) return fail(`${file.name}: ${error.message}`);
  const saved = await registerMedia({ path, file_name: file.name.slice(0, 200), alt_text: base.replace(/[-_]+/g, ' ').slice(0, 300), size_bytes: file.size, ...size });
  if (!saved.ok) return fail(`${file.name}: ${saved.message}`);
  return saved.data ?? null;
}

export function UploadButton({ onDone, multiple = true }: { onDone: (items: Media[]) => void; multiple?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const start = async (files: File[]) => {
    const done: Media[] = [];
    for (const [i, file] of files.entries()) {
      setProgress(files.length > 1 ? `Uploading ${i + 1} of ${files.length}` : 'Uploading');
      const item = await uploadOne(file).catch(() => fail(`${file.name} could not be uploaded.`));
      if (item) done.push(item);
    }
    setProgress(null);
    if (input.current) input.current.value = '';
    if (done.length) {
      toast.success(done.length === 1 ? 'Image uploaded.' : `${done.length} images uploaded.`);
      onDone(done);
    }
  };
  return (
    <>
      <input ref={input} type="file" accept={Object.keys(TYPES).join(',')} multiple={multiple} className="hidden" aria-label="Choose images to upload" onChange={(e) => e.target.files?.length && start([...e.target.files])} />
      <Button onClick={() => input.current?.click()} disabled={!!progress}>{progress ? <LoaderCircle className="size-4 animate-spin" /> : <Upload className="size-4" />}{progress ?? 'Upload'}</Button>
    </>
  );
}

/** Library dialog. Opens on mount; `onPick` receives the chosen items. */
export function MediaDialog({ multiple, onPick, onClose }: { multiple?: boolean; onPick: (items: Media[]) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [state, setState] = useState<{ items: Media[]; total: number; loading: boolean }>({ items: [], total: 0, loading: true });
  const [chosen, setChosen] = useState<Media[]>([]);

  const load = useCallback(async (term: string, at: number) => {
    const result = await listMedia({ search: term, page: at });
    if (!result.ok) {
      toast.error(result.message);
      return setState((s) => ({ ...s, loading: false }));
    }
    setState((s) => ({ items: at === 1 ? result.data!.items : [...s.items, ...result.data!.items], total: result.data!.total, loading: false }));
  }, []);

  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);
  useEffect(() => {
    const timer = setTimeout(() => load(search, page), page === 1 && search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, search, page]);

  const toggle = (item: Media) => {
    if (!multiple) return onPick([item]);
    setChosen((c) => (c.some((x) => x.id === item.id) ? c.filter((x) => x.id !== item.id) : [...c, item]));
  };

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby={heading} className="m-auto h-[min(760px,92dvh)] w-[min(1040px,94vw)] rounded-xl bg-white p-0 shadow-2xl backdrop:bg-black/50">
      <div className="flex h-full flex-col">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4">
          <h2 id={heading} className="mr-auto text-lg">Media library</h2>
          <label className="relative order-last w-full sm:order-none sm:w-64"><span className="sr-only">Search images</span><Search className="absolute top-2.5 left-3 size-4 text-slate-500" /><input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} placeholder="Search" className={cn(inputClass, 'pl-9')} /></label>
          <UploadButton multiple={multiple} onDone={(items) => (multiple ? (setState((s) => ({ ...s, items: [...items, ...s.items], total: s.total + items.length })), setChosen((c) => [...c, ...items])) : onPick(items))} />
          <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className="rounded p-2 hover:bg-slate-100"><X className="size-5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {state.loading ? <p className="py-20 text-center text-slate-600">Loading images…</p> : !state.items.length ? <p className="py-20 text-center text-slate-600">No images found. Try another word, or upload one.</p> : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {state.items.map((m) => {
                const at = chosen.findIndex((x) => x.id === m.id);
                return (
                  <li key={m.id}>
                    <button type="button" aria-pressed={multiple ? at >= 0 : undefined} onClick={() => toggle(m)} className={cn('relative block aspect-square w-full overflow-hidden rounded-lg border-2 bg-slate-100', at >= 0 ? 'border-accent' : 'border-transparent hover:border-slate-400')}>
                      <Image src={m.url} alt={m.alt_text || m.file_name} fill sizes="170px" className="object-cover" />
                      {at >= 0 && <span className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">{at + 1}</span>}
                    </button>
                    <p className="truncate pt-1 text-xs text-slate-600">{m.file_name}</p>
                  </li>
                );
              })}
            </ul>
          )}
          {state.items.length < state.total && !state.loading && <div className="pt-5 text-center"><Button onClick={() => setPage(page + 1)}>Show more</Button></div>}
        </div>
        {multiple && <div className="flex items-center justify-end gap-3 border-t border-slate-200 p-4"><span className="mr-auto text-sm">{chosen.length} selected</span><Button tone="primary" disabled={!chosen.length} onClick={() => onPick(chosen)}>Add images</Button></div>}
      </div>
    </dialog>
  );
}

export function ImageField({ value, onChange, id, invalid }: { value: string | null; onChange: (url: string | null) => void; id: string; invalid?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      {value ? (
        <div className="group relative w-full max-w-xs overflow-hidden rounded-lg border border-slate-300 bg-slate-100">
          <div className="relative aspect-[4/3]"><Image src={value} alt="" fill sizes="320px" className="object-contain" /></div>
          <div className="flex border-t border-slate-200 bg-white text-sm">
            <button id={id} type="button" onClick={() => setOpen(true)} className="flex-1 py-2 hover:bg-slate-50">Replace</button>
            <button type="button" onClick={() => onChange(null)} className="flex-1 border-l border-slate-200 py-2 text-red-700 hover:bg-red-50">Remove</button>
          </div>
        </div>
      ) : (
        <button id={id} type="button" onClick={() => setOpen(true)} className={cn('flex aspect-[4/3] w-full max-w-xs flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed text-sm text-slate-600 transition-colors hover:border-accent hover:text-accent', invalid ? 'border-red-500' : 'border-slate-300')}><ImagePlus className="size-7" strokeWidth={1.5} />Choose an image</button>
      )}
      {open && <MediaDialog onClose={() => setOpen(false)} onPick={([m]) => { onChange(m.url); setOpen(false); }} />}
    </div>
  );
}
