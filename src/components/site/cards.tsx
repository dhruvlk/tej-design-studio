import { Plus } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { BlogCard as BlogCardType, ProjectCard } from '@/lib/types';
import { cn, formatDate } from '@/lib/utils';

/** Aspect ratios cycle so the three-column grid keeps the staggered rhythm of the reference. */
export const RHYTHM = ['aspect-[352/242]', 'aspect-square', 'aspect-[352/268]', 'aspect-square', 'aspect-[352/470]', 'aspect-square', 'aspect-[352/470]', 'aspect-[352/268]', 'aspect-[352/242]'];

function Placeholder() {
  return <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,#ececec_0_6px,#f7f7f7_6px_14px)]" />;
}

/** Standard card: image, then title and category underneath. */
export function ProjectTile({ project: p, aspect = 'aspect-[352/268]', caption = true }: { project: ProjectCard; aspect?: string; caption?: boolean }) {
  return (
    <article>
      <Link href={`/projects/${p.slug}`} className="group block" aria-label={caption ? undefined : p.title}>
        <div className={cn('relative overflow-hidden bg-mist', aspect)}>
          {p.cover_image ? <Image src={p.cover_image} alt={p.cover_alt || p.title} fill sizes="(min-width:1150px) 352px, (min-width:640px) 50vw, 100vw" className="object-cover transition-transform duration-700 ease-out group-hover:scale-105" /> : <Placeholder />}
          <div className="absolute inset-0 flex items-center justify-center bg-[#232323]/80 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
            <Plus className="size-11 translate-y-3 text-white transition-transform duration-300 group-hover:translate-y-0" strokeWidth={1.5} aria-hidden />
          </div>
        </div>
        {/* Without a caption the title still shows on touch screens, where there is no hover */}
        <div className={cn('pt-4 lg:pt-[26px]', !caption && 'lg:hidden')}>
          <h3 className="text-base leading-[27px] font-extrabold tracking-[-0.2px] transition-colors group-hover:text-accent">{p.title}</h3>
          <p className="text-sm leading-[27px]">{p.category?.name ?? p.location}</p>
        </div>
      </Link>
    </article>
  );
}

/** Spans for the four-column metro masonry. Every block fills a 4 × 2 area with no gaps. */
export function metroSpans(count: number) {
  const L = 'col-span-2 row-span-2', W = 'col-span-2', S = '';
  const out: string[] = [];
  for (let i = 0; i + 4 <= count; i += 4) out.push(...((i / 4) % 2 ? [L, S, S, W] : [L, W, S, S]));
  const rest = count % 4;
  if (rest === 1) out.push('col-span-2 row-span-2 lg:col-span-4');
  if (rest === 2) out.push(L, L);
  if (rest === 3) out.push(L, W, W);
  return out;
}
export const METRO_GRID = 'grid grid-cols-2 gap-2.5 sm:gap-5 lg:grid-cols-4 auto-rows-[calc((100vw-42px)/2)] sm:auto-rows-[calc((100vw-60px)/2)] lg:auto-rows-[calc((100vw-133px)/4)]';

/** Full-width masonry with titles revealed on hover. */
export function ProjectMetro({ projects }: { projects: ProjectCard[] }) {
  const spans = metroSpans(projects.length);
  return (
    <div className={cn(METRO_GRID, 'px-4 sm:px-5 lg:px-[29px]')}>
      {projects.map((p, i) => (
        <article key={p.id} data-reveal="image" className={spans[i]}>
          <Link href={`/projects/${p.slug}`} className="group relative block h-full overflow-hidden bg-mist">
            {p.cover_image ? <Image src={p.cover_image} alt={p.cover_alt || p.title} fill sizes={spans[i] ? '(min-width:1024px) 50vw, 100vw' : '(min-width:1024px) 25vw, 50vw'} className="object-cover transition-transform duration-700 ease-out group-hover:scale-105" /> : <Placeholder />}
            <div className="absolute inset-0 flex flex-col items-center justify-end bg-gradient-to-t from-black/75 to-transparent p-4 text-center text-white transition-opacity duration-300 lg:justify-center lg:bg-[#232323]/80 lg:bg-none lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-visible:opacity-100">
              <h3 className="text-sm tracking-[-0.6px] text-white transition-transform duration-300 sm:text-2xl lg:translate-y-4 lg:group-hover:translate-y-0">{p.title}</h3>
              <p className="text-xs leading-6 sm:text-sm">{p.category?.name}</p>
            </div>
          </Link>
        </article>
      ))}
    </div>
  );
}

export function BlogTile({ post: b }: { post: BlogCardType }) {
  return (
    <article data-reveal>
      <Link href={`/blog/${b.slug}`} className="group block">
        <div className="relative aspect-[352/242] overflow-hidden bg-mist">
          {b.cover_image ? <Image src={b.cover_image} alt={b.cover_alt} fill sizes="(min-width:1150px) 352px, (min-width:640px) 50vw, 100vw" className="object-cover transition-transform duration-700 ease-out group-hover:scale-105" /> : <Placeholder />}
        </div>
        <p className="mt-5 font-display text-[13px] font-semibold tracking-[-0.2px] text-[#757575]">{formatDate(b.published_at)}{b.category && `, in ${b.category.name}`}</p>
        <h3 className="mt-1 text-xl leading-7 tracking-[-0.04em] transition-colors group-hover:text-accent">{b.title}</h3>
        <p className="mt-2 text-sm leading-[25px]">{b.excerpt}</p>
      </Link>
    </article>
  );
}
