import { MoveLeft, MoveRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { BlogTile } from '@/components/site/cards';
import { Share } from '@/components/site/share';
import { cleanHtml } from '@/lib/sanitize';
import { absolute } from '@/lib/seo';
import type { BlogCard, BlogDetail } from '@/lib/types';
import { formatDate } from '@/lib/utils';

type Neighbour = { slug: string; title: string } | undefined;

export function BlogView({ post: b, previous, next, related }: { post: BlogDetail; previous?: Neighbour; next?: Neighbour; related: BlogCard[] }) {
  return (
    <>
      <article>
        <header className="relative isolate flex min-h-[70svh] items-center overflow-hidden bg-[#2b2b2b] py-24 text-center text-white lg:min-h-svh">
          {b.cover_image && (
            <div data-parallax className="absolute inset-x-0 -inset-y-[10%] -z-10">
              <Image src={b.cover_image} alt={b.cover_alt} fill priority quality={85} sizes="100vw" className="object-cover" />
              <div className="absolute inset-0 bg-black/55" />
            </div>
          )}
          <div className="mx-auto max-w-[860px] px-6">
            <p data-hero className="font-display text-lg font-semibold sm:text-[26px]">{formatDate(b.published_at) || 'Draft'}</p>
            <h1 data-hero className="mt-5 text-[clamp(36px,5vw,72px)] leading-[1.19] tracking-[-0.6px] text-white">{b.title}</h1>
            <p data-hero className="mt-6 text-lg sm:text-[21px]">
              {b.author && `By ${b.author}`}{b.author && b.category && ' in '}
              {b.category && <Link href={`/blog?category=${b.category.slug}`} className="underline underline-offset-4 hover:no-underline">{b.category.name}</Link>}
            </p>
          </div>
        </header>
        <div className="mx-auto w-[min(913px,100%-48px)] pt-16 lg:pt-[72px]">
          {b.excerpt && <p className="mb-8 font-display text-xl leading-[33px] font-semibold text-ink">{b.excerpt}</p>}
          <div className="prose-tej" dangerouslySetInnerHTML={{ __html: cleanHtml(b.content) }} />
          <div className="mt-14 flex flex-wrap items-center justify-between gap-6 border-t border-line pt-8">
            {b.tags.length > 0 && (
              <div className="flex flex-wrap items-baseline gap-x-3">
                <h2 className="text-base tracking-[-0.2px]">Tags:</h2>
                {b.tags.map((t) => <Link key={t.id} href={`/blog?tag=${t.slug}`} className="text-sm text-accent underline underline-offset-4 hover:no-underline">{t.name}</Link>)}
              </div>
            )}
            <Share url={absolute(`/blog/${b.slug}`)} title={b.title} image={b.cover_image ? absolute(b.cover_image) : undefined} />
          </div>
        </div>
      </article>

      {(previous || next) && (
        <nav aria-label="Articles" className="mx-auto mt-12 grid w-[min(913px,100%-48px)] gap-6 border-y border-line py-8 sm:grid-cols-2">
          <div>{previous && <Link href={`/blog/${previous.slug}`} className="group flex items-center gap-4"><MoveLeft className="size-6 shrink-0 text-accent transition-transform group-hover:-translate-x-1" aria-hidden /><span><span className="block text-sm">Previous article</span><span className="font-display font-bold text-ink transition-colors group-hover:text-accent">{previous.title}</span></span></Link>}</div>
          <div>{next && <Link href={`/blog/${next.slug}`} className="group flex items-center justify-end gap-4 text-right"><span><span className="block text-sm">Next article</span><span className="font-display font-bold text-ink transition-colors group-hover:text-accent">{next.title}</span></span><MoveRight className="size-6 shrink-0 text-accent transition-transform group-hover:translate-x-1" aria-hidden /></Link>}</div>
        </nav>
      )}

      {related.length > 0 && (
        <section className="mt-20 bg-mist py-[76px]">
          <div className="wrap">
            <h2 className="heading mb-10">Related articles</h2>
            <div className="grid gap-x-[22px] gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{related.map((r) => <BlogTile key={r.id} post={r} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}
