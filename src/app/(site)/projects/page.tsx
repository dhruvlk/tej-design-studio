import { Suspense } from 'react';
import { ProjectGrid } from '@/components/site/project-grid';
import { getCategories, getPage, getProjects } from '@/lib/data';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata() {
  const page = await getPage('projects');
  return buildMetadata({ title: page.seo_title, description: page.seo_description, path: '/projects' });
}

export default async function ProjectsPage() {
  const [{ content: c, title }, projects, categories] = await Promise.all([getPage('projects'), getProjects(), getCategories()]);
  return (
    <div className="pb-[60px]">
      <div className="wrap pt-8 pb-8 lg:pt-[131px]">
        <h1 data-hero className="display text-[#232323]">{c.hero_title || title}</h1>
        {c.intro && <p data-hero className="mt-6 max-w-[720px]">{c.intro}</p>}
      </div>
      <Suspense fallback={<div className="wrap h-dvh" />}>
        <ProjectGrid projects={projects} categories={categories.map(({ slug, name, description }) => ({ slug, name, description }))} />
      </Suspense>
    </div>
  );
}
