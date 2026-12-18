import { notFound } from 'next/navigation';
import { ProjectView } from '@/components/site/project-view';
import { getProject, getProjects, getSettings } from '@/lib/data';
import { absolute, buildMetadata, jsonLd } from '@/lib/seo';

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getProjects()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const p = await getProject((await params).slug);
  if (!p) return { title: 'Project not found' };
  return buildMetadata({ title: p.seo_title || p.title, description: p.seo_description || p.tagline, path: `/projects/${p.slug}`, image: p.cover_image });
}

export default async function ProjectPage({ params }: Props) {
  const [project, all, s] = await Promise.all([getProject((await params).slug), getProjects(), getSettings()]);
  if (!project) notFound();
  const data = {
    '@context': 'https://schema.org', '@type': 'CreativeWork', name: project.title, description: project.seo_description || project.tagline, url: absolute(`/projects/${project.slug}`),
    image: [project.cover_image, ...project.images.map((i) => i.url)].filter((u): u is string => !!u).map(absolute), dateCreated: project.completion_date ?? undefined, locationCreated: project.location || undefined, creator: { '@type': 'Organization', name: s.studio_name },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
      <ProjectView project={project} all={all} />
    </>
  );
}
