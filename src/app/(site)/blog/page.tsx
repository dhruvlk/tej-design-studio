import { ArrowRight, Search } from 'lucide-react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { PageHero } from '@/components/site/bits';
import { getBlogCategories, getBlogTags, getPage, getRecentBlogs, searchBlogs } from '@/lib/data';
import { buildMetadata } from '@/lib/seo';
import { cn, formatDate } from '@/lib/utils';

type Query = { page?: string; category?: string; tag?: string; q?: string };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const readQuery = async (input: Props['searchParams']): Promise<Query> => Object.fromEntries(Object.entries(await input).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
const link = (q: Query) => {
  const s = new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => !!e[1] && !(e[0] === 'page' && e[1] === '1'))).toString();
  return s ? `/blog?${s}` : '/blog';
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const [page, q] = [await getPage('blog'), await readQuery(searchParams)];
  const meta = await buildMetadata({ title: page.seo_title, description: page.seo_description, path: link({ page: q.page }), image: page.content.hero_image });
  return q.category || q.tag || q.q ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export default async function BlogPage({ searchParams }: Props) {
  const q = await readQuery(searchParams);
  const page = Math.min(500, Math.max(1, Math.trunc(Number(q.page)) || 1));
  const [{ content: c, title }, { posts, pages }, categories, tags, latest] = await Promise.all([
    getPage('blog'), searchBlogs({ page, category: q.category, tag: q.tag, search: q.q }), getBlogCategories(), getBlogTags(), getRecentBlogs(4),
  ]);
  const filter = categories.find((x) => x.slug === q.category)?.name ?? tags.find((x) => x.slug === q.tag)?.name ?? q.q;

  return (
    <>
      <PageHero title={c.hero_title || title} image={c.hero_image}>
        <nav aria-label="Breadcrumb" className="text-white"><Link href="/" className="link-underline">Home</Link> / <span aria-current="page">{title}</span></nav>
      </PageHero>
      <div className="wrap grid gap-14 py-12 lg:grid-cols-[1fr_255px] lg:gap-10">
        <div>
          {filter && <p className="mb-8 border-l-4 border-accent pl-4">Showing articles for <strong className="text-ink">{filter}</strong>. <Link href="/blog" className="text-accent underline underline-offset-4">Clear</Link></p>}
          {!posts.length && <p className="py-16">No articles found. Try another word or <Link href="/blog" className="text-accent underline underline-offset-4">see everything</Link>.</p>}
          {posts.map((b, i) => (
            <article key={b.id} data-reveal className="mb-[45px] border-b border-line pb-11">
              {b.cover_image && (
                <Link href={`/blog/${b.slug}`} tabIndex={-1} aria-hidden className="group relative block aspect-[805/503] overflow-hidden bg-mist">
                  <Image src={b.cover_image} alt="" fill priority={i === 0} sizes="(min-width:1024px) 805px, 100vw" className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
                </Link>
              )}
              <p className="mt-7 font-display text-sm font-semibold tracking-[-0.2px] text-[#757575]">
                {formatDate(b.published_at)}{b.category && <>, in <Link href={link({ category: b.category.slug })} className="hover:text-accent">{b.category.name}</Link></>}{b.author && `, by ${b.author}`}
              </p>
              <h2 className="text-2xl leading-8 tracking-[-0.06em]"><Link href={`/blog/${b.slug}`} className="transition-colors hover:text-accent">{b.title}</Link></h2>
              <p className="mt-5 before:mr-2.5 before:inline-block before:h-1.5 before:w-[30px] before:bg-[#d5d5d5] before:align-middle">{b.excerpt}</p>
              <Link href={`/blog/${b.slug}`} aria-label={`Read more: ${b.title}`} className="group mt-5 inline-flex items-center gap-2 text-[13px] font-bold tracking-[1px] text-accent uppercase">Read more <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></Link>
            </article>
          ))}
          {pages > 1 && (
            <nav aria-label="Pagination" className="flex gap-2">
              {Array.from({ length: pages }, (_, n) => n + 1).map((n) => (
                <Link key={n} href={link({ ...q, page: String(n) })} aria-label={`Page ${n}`} aria-current={n === page ? 'page' : undefined} className={cn('flex size-11 items-center justify-center rounded-full border-2 border-accent text-sm font-bold transition-colors hover:bg-accent hover:text-white', n === page ? 'bg-accent text-white' : 'text-accent')}>{n}</Link>
              ))}
            </nav>
          )}
        </div>

        <aside className="space-y-9 text-sm" aria-label="Journal sidebar">
          <form action="/blog" role="search" className="flex h-12 items-center rounded-full border-2 border-[#ebebeb] pr-2 pl-5 focus-within:border-accent">
            <input type="search" name="q" defaultValue={q.q} aria-label="Search articles" placeholder="Search" className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-[#767676]" />
            <button type="submit" aria-label="Search" className="p-2 hover:text-accent"><Search className="size-4" /></button>
          </form>
          <section><h2 className="text-base tracking-[-0.2px]">Latest Posts</h2>
            <ul className="mt-5 space-y-4">{latest.map((b) => <li key={b.id}><Link href={`/blog/${b.slug}`} className="block leading-5 hover:text-accent">{b.title}</Link><span className="font-display text-[13px] font-semibold tracking-[-0.2px] text-accent">{formatDate(b.published_at)}</span></li>)}</ul>
          </section>
          <section><h2 className="text-base tracking-[-0.2px]">Categories</h2>
            <ul className="mt-4 space-y-2">{categories.map((x) => <li key={x.id}><Link href={link({ category: x.slug })} aria-current={x.slug === q.category ? 'true' : undefined} className="link-underline hover:text-accent">{x.name}</Link></li>)}</ul>
          </section>
          <section><h2 className="text-base tracking-[-0.2px]">Tags</h2>
            <ul className="mt-4 flex flex-wrap gap-x-2.5">{tags.map((x) => <li key={x.id}><Link href={link({ tag: x.slug })} className="text-accent underline underline-offset-4 hover:no-underline">{x.name}</Link></li>)}</ul>
          </section>
        </aside>
      </div>
    </>
  );
}
