'use client';

import { ArrowLeft, ArrowRight, ImagePlus, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { MediaDialog } from '@/components/admin/media-picker';
import { Button, inputClass } from '@/components/admin/ui';
import { cn, move } from '@/lib/utils';

export type GalleryImage = { url: string; alt_text: string; caption: string };

export function GalleryField({ value, onChange }: { value: GalleryImage[]; onChange: (images: GalleryImage[]) => void }) {
  const [open, setOpen] = useState(false);
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const patch = (i: number, change: Partial<GalleryImage>) => onChange(value.map((img, n) => (n === i ? { ...img, ...change } : img)));
  return (
    <div>
      {value.length > 0 && (
        <ul className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {value.map((img, i) => (
            <li key={`${img.url}-${i}`} onDragOver={(e) => { if (dragged !== null) { e.preventDefault(); setOver(i); } }} onDrop={(e) => { e.preventDefault(); if (dragged !== null) onChange(move(value, dragged, i)); setDragged(null); setOver(null); }}
              className={cn('overflow-hidden rounded-lg border bg-white', dragged === i && 'opacity-45', over === i && dragged !== i ? 'border-accent ring-2 ring-accent/25' : 'border-slate-300')}>
              <div draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; setDragged(i); }} onDragEnd={() => { setDragged(null); setOver(null); }} className="relative aspect-[4/3] cursor-grab bg-slate-100">
                <Image src={img.url} alt="" fill sizes="300px" draggable={false} className="pointer-events-none object-cover" />
                <span className="absolute top-2 left-2 rounded bg-black/70 px-2 text-xs leading-5 text-white">{i + 1}</span>
              </div>
              <div className="flex border-b border-slate-200">
                {([['Move earlier', ArrowLeft, () => onChange(move(value, i, i - 1)), i === 0], ['Move later', ArrowRight, () => onChange(move(value, i, i + 1)), i === value.length - 1], ['Remove from gallery', Trash2, () => onChange(value.filter((_, n) => n !== i)), false]] as const).map(([label, Icon, run, disabled]) => (
                  <button key={label} type="button" title={label} aria-label={`${label}, image ${i + 1}`} disabled={disabled} onClick={run} className="flex flex-1 justify-center py-2.5 text-slate-700 hover:bg-slate-50 disabled:opacity-30"><Icon className="size-4" /></button>
                ))}
              </div>
              <div className="space-y-2 p-3">
                <input aria-label={`Description of image ${i + 1}`} placeholder="Image description" maxLength={300} value={img.alt_text} onChange={(e) => patch(i, { alt_text: e.target.value })} className={inputClass} />
                <input aria-label={`Caption of image ${i + 1}`} placeholder="Caption (optional)" maxLength={300} value={img.caption} onChange={(e) => patch(i, { caption: e.target.value })} className={inputClass} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <Button onClick={() => setOpen(true)}><ImagePlus className="size-4" />Add images</Button>
      {open && <MediaDialog multiple onClose={() => setOpen(false)} onPick={(items) => { onChange([...value, ...items.map((m) => ({ url: m.url, alt_text: m.alt_text, caption: '' }))]); setOpen(false); }} />}
    </div>
  );
}
