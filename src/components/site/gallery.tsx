'use client';

import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { METRO_GRID, metroSpans } from '@/components/site/cards';
import { cn } from '@/lib/utils';

type Picture = { url: string; alt: string; caption?: string };

/** Images that open in a full-screen viewer. `stack` is the Layout A column, `metro` the Layout B masonry. */
export function Gallery({ images, variant }: { images: Picture[]; variant: 'stack' | 'metro' }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const spans = metroSpans(images.length);
  const step = (by: number) => setIndex((i) => (i + by + images.length) % images.length);
  const open = (i: number) => {
    setIndex(i);
    dialog.current?.showModal();
  };
  const current = images[index];
  if (!current) return null;

  return (
    <>
      <div className={variant === 'stack' ? 'space-y-[22px]' : METRO_GRID}>
        {images.map((img, i) => (
          <figure key={img.url + i} data-reveal="image" className={variant === 'metro' ? spans[i] : undefined}>
            <button type="button" onClick={() => open(i)} aria-label={`Enlarge image: ${img.alt || i + 1}`} className={cn('group relative block w-full overflow-hidden bg-mist', variant === 'stack' ? 'aspect-[713/475]' : 'h-full')}>
              <Image src={img.url} alt={img.alt} fill sizes={variant === 'stack' ? '(min-width:1024px) 713px, 100vw' : '(min-width:1024px) 50vw, 100vw'} className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
            </button>
            {variant === 'stack' && img.caption && <figcaption className="pt-2 text-sm">{img.caption}</figcaption>}
          </figure>
        ))}
      </div>

      <dialog
        ref={dialog}
        aria-label="Image viewer"
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-black/95 text-white backdrop:bg-black/80"
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') step(-1);
          if (e.key === 'ArrowRight') step(1);
        }}
      >
        <div className="pointer-events-none flex h-full flex-col p-4 sm:px-20 sm:py-8">
          <div className="relative min-h-0 flex-1">
            <Image key={current.url} src={current.url} alt={current.alt} fill sizes="100vw" quality={85} className="object-contain" />
          </div>
          <p className="pt-4 text-center text-sm" aria-live="polite">{index + 1} / {images.length}{(current.caption || current.alt) && ` · ${current.caption || current.alt}`}</p>
        </div>
        <button type="button" autoFocus aria-label="Close viewer" onClick={() => dialog.current?.close()} className="absolute top-4 right-4 rounded-full bg-black/60 p-3 hover:bg-accent"><X className="size-6" /></button>
        {images.length > 1 && (
          <>
            <button type="button" aria-label="Previous image" onClick={() => step(-1)} className="absolute top-1/2 left-4 -translate-y-1/2 rounded-full bg-black/60 p-3 hover:bg-accent"><ChevronLeft className="size-6" /></button>
            <button type="button" aria-label="Next image" onClick={() => step(1)} className="absolute top-1/2 right-4 -translate-y-1/2 rounded-full bg-black/60 p-3 hover:bg-accent"><ChevronRight className="size-6" /></button>
          </>
        )}
      </dialog>
    </>
  );
}
