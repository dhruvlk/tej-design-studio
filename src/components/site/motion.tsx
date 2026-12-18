'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { usePathname, useSearchParams } from 'next/navigation';

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Drives every scroll effect on the public site from data attributes, so pages stay server components:
 * data-reveal (up | left | right | image), data-parallax, data-hero and data-count.
 */
export function Motion() {
  const key = `${usePathname()}?${useSearchParams()}`;

  useGSAP(
    () => {
      document.documentElement.classList.add('motion-ready');
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (document.querySelector('[data-hero]')) gsap.fromTo('[data-hero]', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.12, delay: 0.1 });

        const items = gsap.utils.toArray<HTMLElement>('[data-reveal]');
        const from: Record<string, gsap.TweenVars> = { left: { x: -50 }, right: { x: 50 }, image: { scale: 1.04, y: 24 }, up: { y: 40 } };
        items.forEach((el) => gsap.set(el, from[el.dataset.reveal ?? 'up'] ?? from.up));
        ScrollTrigger.batch(items, {
          start: 'top 90%',
          once: true,
          onEnter: (batch) => gsap.to(batch, { opacity: 1, x: 0, y: 0, scale: 1, duration: 0.9, ease: 'power3.out', stagger: 0.1, clearProps: 'transform' }),
        });

        gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
          gsap.fromTo(el, { yPercent: -9 }, { yPercent: 9, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
        });

        gsap.utils.toArray<HTMLElement>('[data-count]').forEach((el) => {
          const match = /^(\D*)(\d+)(.*)$/.exec(el.dataset.count ?? '');
          if (!match) return;
          const counter = { n: 0 };
          gsap.to(counter, {
            n: Number(match[2]), duration: 1.6, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true },
            onUpdate: () => { el.textContent = `${match[1]}${Math.round(counter.n)}${match[3]}`; },
          });
        });
      });
      return () => mm.revert();
    },
    { dependencies: [key], revertOnUpdate: true },
  );

  return null;
}
