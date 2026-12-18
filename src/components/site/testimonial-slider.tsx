'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Star } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { Testimonial } from '@/lib/types';
import { cn } from '@/lib/utils';

export function TestimonialSlider({ items }: { items: Testimonial[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || items.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => !document.hidden && setIndex((i) => (i + 1) % items.length), 7000);
    return () => clearInterval(timer);
  }, [paused, index, items.length]);

  useGSAP(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(`[data-item="${index}"] [data-part]`, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: 'power3.out' });
  }, { dependencies: [index], scope: root });

  return (
    <div ref={root} role="region" aria-label="Client testimonials" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} className="wrap">
      {/* All slides share one grid cell so the tallest sets the height */}
      <div className="grid">
        {items.map((t, i) => (
          <figure key={t.id} data-item={i} inert={i !== index} className={cn('col-start-1 row-start-1 flex flex-col items-start gap-8 sm:flex-row sm:gap-10', i !== index && 'invisible')}>
            {t.photo_url && (
              <div data-part className="relative size-[150px] shrink-0 overflow-hidden rounded-full lg:size-[242px]">
                <Image src={t.photo_url} alt="" fill sizes="242px" className="object-cover" />
              </div>
            )}
            <div className="lg:pt-4">
              {t.headline && <p data-part className="font-display text-2xl font-bold lg:text-[30px] lg:leading-[48px]">{t.headline}</p>}
              <p data-part className="mt-2 mb-3 flex gap-1" role="img" aria-label={`Rated ${t.rating} out of 5`}>
                {Array.from({ length: t.rating }, (_, n) => <Star key={n} className="size-4 fill-current" aria-hidden />)}
              </p>
              <blockquote data-part className="max-w-[760px] font-medium">{t.review}</blockquote>
              <figcaption data-part className="mt-6">
                <span className="block font-display text-xl font-bold">{t.client_name}</span>
                <span className="text-sm">{t.designation}</span>
              </figcaption>
            </div>
          </figure>
        ))}
      </div>
      {items.length > 1 && (
        <div className="mt-6 flex justify-end">
          {items.map((t, i) => (
            <button key={t.id} type="button" aria-label={`Show testimonial ${i + 1}`} aria-current={i === index} onClick={() => setIndex(i)} className="group p-2">
              <span className="block size-2.5 rounded-full bg-white/50 transition-colors group-hover:bg-white group-aria-[current=true]:bg-white" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
