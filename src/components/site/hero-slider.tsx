'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { MoveLeft, MoveRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { HeroSlide } from '@/lib/types';
import { cn } from '@/lib/utils';

const AUTOPLAY_MS = 6500;
const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const root = useRef<HTMLElement>(null);
  const [{ index, previous, direction }, setState] = useState({ index: 0, previous: -1, direction: 1 });
  const [paused, setPaused] = useState(false);
  const touchX = useRef(0);

  const go = useCallback((to: number, dir: number) => {
    setState((s) => {
      const next = (to + slides.length) % slides.length;
      return next === s.index ? s : { index: next, previous: s.index, direction: dir };
    });
  }, [slides.length]);

  useEffect(() => {
    if (paused || slides.length < 2 || prefersStill()) return;
    const timer = setInterval(() => !document.hidden && go(index + 1, 1), AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [go, index, paused, slides.length]);

  useGSAP(
    () => {
      const all = gsap.utils.toArray<HTMLElement>('[data-slide]', root.current);
      const current = all[index];
      const last = all[previous];
      if (!current) return;
      const still = prefersStill();
      const duration = still ? 0 : 1.1;
      gsap.killTweensOf(all);
      gsap.set(all, { autoAlpha: 0, zIndex: 0 });
      gsap.set(current, { autoAlpha: 1, zIndex: 2, xPercent: 0 });
      if (last) {
        gsap.set(last, { autoAlpha: 1, zIndex: 1 });
        gsap.fromTo(current, { xPercent: 100 * direction }, { xPercent: 0, duration, ease: 'power3.inOut' });
        gsap.fromTo(last, { xPercent: 0 }, { xPercent: -35 * direction, duration, ease: 'power3.inOut', onComplete: () => { gsap.set(last, { autoAlpha: 0, xPercent: 0 }); } });
      }
      if (still) return;
      gsap.fromTo(current.querySelector('[data-zoom]'), { scale: 1.12 }, { scale: 1, duration: 7, ease: 'power1.out' });
      gsap.fromTo(current.querySelectorAll('[data-text]'), { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'power3.out', stagger: 0.14, delay: last ? 0.55 : 0.2 });
    },
    { dependencies: [index], scope: root },
  );

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-label="Studio highlights"
      className="relative h-[calc(100svh-70px)] min-h-[520px] overflow-hidden bg-night text-white lg:h-svh"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(index - 1, -1);
        if (e.key === 'ArrowRight') go(index + 1, 1);
      }}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const delta = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(delta) > 50) go(index + (delta < 0 ? 1 : -1), delta < 0 ? 1 : -1);
      }}
    >
      {slides.map((slide, i) => {
        const Heading = i === 0 ? 'h1' : 'h2';
        return (
          <div key={slide.heading + i} data-slide role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`} inert={i !== index} className={cn('absolute inset-0 overflow-hidden', i !== 0 && 'invisible')}>
            <div data-zoom className="absolute inset-0">
              {slide.image && <Image src={slide.image} alt="" fill priority={i === 0} quality={85} sizes="100vw" className="object-cover" />}
            </div>
            <div className="absolute inset-0 bg-black/50" />
            <div className="relative flex h-full flex-col items-center justify-center px-5 text-center">
              <Heading data-text className="text-[clamp(44px,12.4vw,171px)] leading-[1.06] tracking-[-0.058em] text-white">{slide.heading}</Heading>
              <p data-text className="mt-3 max-w-[880px] text-base font-medium sm:text-[21px] sm:leading-8">{slide.subtitle}</p>
              <div data-text className="mt-9 flex flex-wrap justify-center gap-4 lg:mt-14 lg:gap-5">
                {slide.primary_label && <Link href={slide.primary_href || '/'} className="btn btn-solid">{slide.primary_label}</Link>}
                {slide.secondary_label && <Link href={slide.secondary_href || '/'} className="btn btn-ghost">{slide.secondary_label}</Link>}
              </div>
            </div>
          </div>
        );
      })}
      {slides.length > 1 && (
        <>
          <button type="button" aria-label="Previous slide" onClick={() => go(index - 1, -1)} className="absolute top-1/2 left-[46px] z-10 hidden -translate-y-1/2 p-2 transition-transform hover:-translate-x-1 md:block"><MoveLeft className="size-12" /></button>
          <button type="button" aria-label="Next slide" onClick={() => go(index + 1, 1)} className="absolute top-1/2 right-[46px] z-10 hidden -translate-y-1/2 p-2 transition-transform hover:translate-x-1 md:block"><MoveRight className="size-12" /></button>
          <div className="absolute inset-x-0 bottom-9 z-10 flex justify-center">
            {slides.map((s, i) => (
              <button key={i} type="button" aria-label={`Show slide ${i + 1}: ${s.heading}`} aria-current={i === index} onClick={() => go(i, i > index ? 1 : -1)} className="group p-2.5">
                <span className="block size-4 rounded-full bg-white/55 transition-colors group-hover:bg-white group-aria-[current=true]:bg-white" />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
