import { notFound } from 'next/navigation';
import { PreviewBar } from '@/components/site/preview-bar';
import { ProjectView } from '@/components/site/project-view';
import { requireProfile } from '@/lib/auth';
import { getProjects, PROJECT_DETAIL } from '@/lib/data';
import { createSessionClient } from '@/lib/supabase/server';
import type { ProjectDetail } from '@/lib/types';

export const metadata = { title: 'Preview', robots: { index: false, follow: false } };

export default async function ProjectPreview({ params }: { params: Promise<{ id: string }> }) {
  await requireProfile();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createSessionClient();
  const { data, error } = await supabase.from('projects').select(PROJECT_DETAIL).eq('id', id).order('sort_order', { referencedTable: 'project_images' }).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) notFound();
  const project = data as unknown as ProjectDetail;
  return <><PreviewBar status={project.status} editHref={`/admin/projects/${id}`} /><ProjectView project={project} all={await getProjects()} /></>;
}
