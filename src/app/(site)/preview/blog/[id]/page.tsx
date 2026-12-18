import { notFound } from 'next/navigation';
import { BlogView } from '@/components/site/blog-view';
import { PreviewBar } from '@/components/site/preview-bar';
import { requireProfile } from '@/lib/auth';
import { BLOG_DETAIL, getRelatedBlogs, toBlogDetail } from '@/lib/data';
import { createSessionClient } from '@/lib/supabase/server';

export const metadata = { title: 'Preview', robots: { index: false, follow: false } };

export default async function BlogPreview({ params }: { params: Promise<{ id: string }> }) {
  await requireProfile();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createSessionClient();
  const { data, error } = await supabase.from('blogs').select(BLOG_DETAIL).eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) notFound();
  const post = toBlogDetail(data);
  return <><PreviewBar status={post.status} editHref={`/admin/blogs/${id}`} /><BlogView post={post} related={await getRelatedBlogs(post)} /></>;
}
