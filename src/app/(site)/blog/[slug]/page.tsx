import { notFound } from 'next/navigation';
import { BlogView } from '@/components/site/blog-view';
import { getAllBlogSlugs, getBlog, getRelatedBlogs, getSettings } from '@/lib/data';
import { absolute, buildMetadata, jsonLd } from '@/lib/seo';

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getAllBlogSlugs()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const b = await getBlog((await params).slug);
  if (!b) return { title: 'Article not found' };
  return buildMetadata({ title: b.seo_title || b.title, description: b.seo_description || b.excerpt, path: `/blog/${b.slug}`, image: b.cover_image, type: 'article', publishedTime: b.published_at });
}

export default async function BlogPostPage({ params }: Props) {
  const post = await getBlog((await params).slug);
  if (!post) notFound();
  const [all, related, s] = await Promise.all([getAllBlogSlugs(), getRelatedBlogs(post), getSettings()]);
  const at = all.findIndex((b) => b.id === post.id);
  const data = {
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.excerpt, url: absolute(`/blog/${post.slug}`), image: post.cover_image ? absolute(post.cover_image) : undefined,
    datePublished: post.published_at ?? undefined, dateModified: post.updated_at, author: { '@type': 'Organization', name: post.author || s.studio_name }, publisher: { '@type': 'Organization', name: s.studio_name },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
      {/* Newest first, so the previous article is the one after this in the list */}
      <BlogView post={post} previous={all[at + 1]} next={at > 0 ? all[at - 1] : undefined} related={related} />
    </>
  );
}
