'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRouter, useSearchParams } from 'next/navigation';
import { useRef, useState, useSyncExternalStore } from 'react';
import { ProjectTile, RHYTHM } from '@/components/site/cards';
import type { ProjectCard } from '@/lib/types';

const PAGE = 9;

function subscribe(notify: () => void) {
  window.addEventListener('resize', notify);
  return () => window.removeEventListener('resize', notify);
}
const columnCount = () => (innerWidth >= 1024 ? 3 : innerWidth >= 640 ? 2 : 1);

type Props = { projects: ProjectCard[]; categories: { slug: string; name: string; description: string }[] };

export function ProjectGrid({ projects, categories }: Props) {
  const active = useSearchParams().get('category') ?? '';
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const [limit, setLimit] = useState(PAGE);
  const columns = useSyncExternalStore(subscribe, columnCount, () => 3);

  const matching = active ? projects.filter((p) => p.category?.slug === active) : projects;
  const shown = matching.slice(0, limit);

  useGSAP(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const fresh = limit > PAGE ? root.current?.querySelectorAll('[data-late]') : root.current?.querySelectorAll('[data-tile]');
    if (fresh?.length) gsap.fromTo(fresh, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.07 });
  }, { dependencies: [active, limit], scope: root });

  const choose = (slug: string) => {
    setLimit(PAGE);
    router.replace(slug ? `/projects?category=${slug}` : '/projects', { scroll: false });
  };

  return (
    <div ref={root} className="wrap">
      <div role="group" aria-label="Filter projects by category" className="flex flex-wrap gap-x-[34px] gap-y-2 font-display text-sm font-bold text-ink">
        {[{ slug: '', name: 'All' }, ...categories].map((c) => (
          <button key={c.slug} type="button" aria-pressed={active === c.slug} onClick={() => choose(c.slug)} className="link-underline py-1.5 aria-pressed:text-accent">{c.name}</button>
        ))}
      </div>
      <p className="mt-2 min-h-[27px] text-sm" aria-live="polite">{categories.find((c) => c.slug === active)?.description ?? ''}</p>

      {shown.length ? (
        // Masonry: deal cards across the columns in reading order
        <div className="mt-8 flex flex-col gap-10 sm:flex-row sm:gap-[22px]">
          {Array.from({ length: columns }, (_, c) => (
            <div key={c} className="flex min-w-0 flex-1 flex-col gap-10">
              {shown.map((p, i) => i % columns === c && (
                <div key={p.id} data-tile data-late={i >= PAGE ? '' : undefined}><ProjectTile project={p} aspect={RHYTHM[i % RHYTHM.length]} /></div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <p className="py-24 text-center">No projects in this category yet. <button type="button" onClick={() => choose('')} className="text-accent underline underline-offset-4">Show all projects</button></p>
      )}

      {matching.length > limit && (
        <div className="mt-14 text-center">
          <button type="button" onClick={() => setLimit(limit + PAGE)} className="btn btn-outline">Show more</button>
        </div>
      )}
    </div>
  );
}
