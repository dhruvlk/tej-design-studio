import { MoveLeft, MoveRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { ProjectTile } from '@/components/site/cards';
import { Gallery } from '@/components/site/gallery';
import { Share } from '@/components/site/share';
import { cleanHtml } from '@/lib/sanitize';
import { absolute } from '@/lib/seo';
import type { ProjectCard, ProjectDetail } from '@/lib/types';
import { cn, formatDate, paragraphs } from '@/lib/utils';

type Props = { project: ProjectDetail; all: ProjectCard[] };

function facts(p: ProjectDetail) {
  return [
    { label: 'Completed', value: formatDate(p.completion_date, 'month') },
    { label: 'Client', value: p.client },
    { label: 'Location', value: p.location },
    { label: 'Category', value: p.category?.name ?? '' },
    { label: 'Area', value: p.area },
    ...p.specifications,
  ].filter((f) => f.value);
}

/** Layout A: cover, then a sticky text column beside a tall stack of images. */
function LayoutA({ p }: { p: ProjectDetail }) {
  return (
    <div className="wrap">
      <h1 data-hero className="pt-8 text-[clamp(36px,4vw,58px)] leading-[1.3] tracking-[-1.8px] lg:pt-[148px]">{p.title}</h1>
      {p.cover_image && (
        <div data-hero className="relative mt-8 aspect-[4/3] overflow-hidden bg-mist sm:aspect-[1100/560]">
          <Image src={p.cover_image} alt={p.cover_alt} fill priority quality={85} sizes="(min-width:1150px) 1100px, 100vw" className="object-cover" />
        </div>
      )}
      <div className="mt-[22px] grid gap-10 lg:grid-cols-[347px_1fr] lg:gap-10">
        <div className="lg:sticky lg:top-[84px] lg:self-start lg:pt-3">
          {p.tagline && <h2 className="text-2xl leading-[34px] tracking-[-0.6px]">{p.tagline}</h2>}
          <div className="mt-4 space-y-4 text-sm leading-[27px]">{paragraphs(p.description).map((t) => <p key={t}>{t}</p>)}</div>
          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5">
            {facts(p).map((f) => (
              <div key={f.label}>
                <dt className="font-display text-base leading-[27px] font-bold tracking-[-0.2px] text-ink">{f.label}</dt>
                <dd className="text-sm leading-6">{f.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-9"><Share url={absolute(`/projects/${p.slug}`)} title={p.title} image={p.cover_image ? absolute(p.cover_image) : undefined} /></div>
        </div>
        <div>
          <Gallery variant="stack" images={p.images.map((i) => ({ url: i.url, alt: i.alt_text, caption: i.caption }))} />
          {p.content && <div data-reveal className="prose-tej mt-12" dangerouslySetInnerHTML={{ __html: cleanHtml(p.content) }} />}
        </div>
      </div>
    </div>
  );
}

/** Layout B: centred title, full-width metro masonry, a fact strip and alternating image / text rows. */
function LayoutB({ p }: { p: ProjectDetail }) {
  const pictures = [...(p.cover_image ? [{ url: p.cover_image, alt: p.cover_alt, caption: '' }] : []), ...p.images.map((i) => ({ url: i.url, alt: i.alt_text, caption: i.caption }))];
  // Keep two photographs back for the story rows when there are enough to share.
  const held = pictures.length >= 5 ? pictures.slice(-2) : [];
  const metro = held.length ? pictures.slice(0, -2) : pictures;
  const story = [
    { key: 'about', heading: p.tagline, body: <div className="space-y-5">{paragraphs(p.description).map((t) => <p key={t}>{t}</p>)}</div> },
    { key: 'detail', heading: '', body: p.content ? <div className="prose-tej" dangerouslySetInnerHTML={{ __html: cleanHtml(p.content) }} /> : null },
  ].filter((s) => s.body);

  return (
    <>
      <div className="wrap pt-8 text-center lg:pt-[131px]">
        <h1 data-hero className="display">{p.title}</h1>
        <p data-hero className="mt-5 text-lg font-medium">{[p.category?.name, p.location].filter(Boolean).join(' / ')}</p>
      </div>
      <div className="mt-12 px-4 sm:px-5 lg:mt-[76px] lg:px-[29px]"><Gallery variant="metro" images={metro} /></div>
      <dl className="wrap mt-[70px] grid grid-cols-2 gap-x-[30px] gap-y-8 border-b border-line pb-12 md:grid-cols-4">
        {facts(p).map((f) => (
          <div key={f.label} data-reveal className="border-t-[7px] border-accent pt-4">
            <dt className="text-sm leading-6">{f.label}</dt>
            <dd className="font-display text-lg leading-7 font-bold tracking-[-0.4px] text-ink">{f.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-[70px] space-y-[70px]">
        {story.map((s, i) => (
          <section key={s.key} className={cn('wrap', held[i] && 'grid items-center gap-10 lg:grid-cols-2 lg:gap-[70px]')}>
            {held[i] && (
              <div data-reveal={i % 2 ? 'right' : 'left'} className={cn('relative aspect-[4/3] overflow-hidden bg-mist lg:aspect-[515/560]', i % 2 === 1 && 'lg:order-2')}>
                <Image src={held[i].url} alt={held[i].alt} fill sizes="(min-width:1024px) 515px, 100vw" className="object-cover" />
              </div>
            )}
            <div data-reveal>
              {s.heading && <h2 className="heading mb-5">{s.heading}</h2>}
              {s.body}
            </div>
          </section>
        ))}
      </div>
      <div className="wrap mt-12 flex justify-center"><Share url={absolute(`/projects/${p.slug}`)} title={p.title} image={p.cover_image ? absolute(p.cover_image) : undefined} /></div>
    </>
  );
}

export function ProjectView({ project: p, all }: Props) {
  const at = all.findIndex((x) => x.id === p.id);
  const previous = at > 0 ? all[at - 1] : undefined;
  const next = at >= 0 ? all[at + 1] : undefined;
  const others = all.filter((x) => x.id !== p.id);
  const related = [...others.filter((x) => p.category && x.category?.slug === p.category.slug), ...others.filter((x) => !p.category || x.category?.slug !== p.category.slug)].slice(0, 3);
  const arrow = 'group flex items-center gap-4 text-sm transition-colors hover:text-accent';

  return (
    <>
      {p.layout === 'B' ? <LayoutB p={p} /> : <LayoutA p={p} />}

      <nav aria-label="Projects" className="wrap mt-[70px] grid grid-cols-[1fr_auto_1fr] items-center border-t border-line py-8">
        <div>{previous && <Link href={`/projects/${previous.slug}`} className={arrow}><MoveLeft className="size-6 transition-transform group-hover:-translate-x-1" aria-hidden /><span className="sr-only">Previous project: </span><span className="hidden sm:inline">{previous.title}</span></Link>}</div>
        <Link href="/projects" aria-label="All projects" className="grid grid-cols-2 gap-1 p-2 text-accent transition-transform hover:scale-110">{[0, 1, 2, 3].map((n) => <span key={n} className="size-2.5 rounded-full bg-current" />)}</Link>
        <div className="flex justify-end">{next && <Link href={`/projects/${next.slug}`} className={arrow}><span className="sr-only">Next project: </span><span className="hidden sm:inline">{next.title}</span><MoveRight className="size-6 transition-transform group-hover:translate-x-1" aria-hidden /></Link>}</div>
      </nav>

      {related.length > 0 && (
        <section className="mt-8 bg-mist py-[76px]">
          <div className="wrap">
            <h2 className="heading mb-10">Related projects</h2>
            <div className="grid gap-x-[22px] gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{related.map((r) => <div key={r.id} data-reveal><ProjectTile project={r} /></div>)}</div>
          </div>
        </section>
      )}
    </>
  );
}
