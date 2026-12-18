import type { Field, Resource, Section } from '@/lib/admin/fields';

const seo: Section = {
  title: 'Search engines', aside: true, description: 'Leave blank to use the title and summary.',
  fields: [
    { name: 'seo_title', label: 'SEO title', type: 'text', max: 70, wide: true, help: 'About 60 characters.' },
    { name: 'seo_description', label: 'SEO description', type: 'textarea', max: 200, wide: true, help: 'About 155 characters.' },
  ],
};
const order: Field = { name: 'sort_order', label: 'Display order', type: 'number', help: 'Lower numbers come first.' };
const slug = (from: string): Field => ({ name: 'slug', label: 'Slug', type: 'slug', from, required: true, help: 'The last part of the web address.' });
const active: Field = { name: 'is_active', label: 'Visible on the website', type: 'switch', default: true };

export const RESOURCES: Record<string, Resource> = {
  projects: {
    key: 'projects', table: 'projects', title: 'Projects', singular: 'project', description: 'Everything in the public portfolio.', titleField: 'title', imageField: 'cover_image', publishable: true, ordered: true,
    select: '*,category:project_categories(name)', publicPath: '/projects', preview: 'projects',
    columns: [{ name: 'category', label: 'Category', type: 'relation', from: 'name' }, { name: 'layout', label: 'Layout' }, { name: 'completion_date', label: 'Completed', type: 'date' }, { name: 'is_featured', label: 'Featured', type: 'featured' }, { name: 'status', label: 'Status', type: 'status' }],
    sections: [
      { title: 'Project', fields: [
        { name: 'title', label: 'Title', type: 'text', required: true, max: 160, wide: true },
        { name: 'tagline', label: 'Tagline', type: 'text', max: 160, wide: true, help: 'One short line shown as the heading beside the description.' },
        { name: 'description', label: 'Description', type: 'textarea', max: 5000, wide: true, help: 'Leave an empty line between paragraphs.' },
        { name: 'content', label: 'Further detail', type: 'richtext', wide: true },
      ] },
      { title: 'Images', fields: [
        { name: 'cover_image', label: 'Cover image', type: 'image' },
        { name: 'cover_alt', label: 'Cover image description', type: 'text', max: 300, help: 'Read aloud by screen readers.' },
        { name: 'images', label: 'Gallery', type: 'gallery', wide: true, virtual: true, help: 'Drag to reorder, or use the arrows.' },
      ] },
      { title: 'Facts', fields: [
        { name: 'location', label: 'Location', type: 'text' }, { name: 'client', label: 'Client', type: 'text' },
        { name: 'area', label: 'Area', type: 'text', max: 80 }, { name: 'completion_date', label: 'Completion date', type: 'date' },
        { name: 'specifications', label: 'Specifications', type: 'list', itemLabel: 'specification', wide: true, max: 12, fields: [{ name: 'label', label: 'Label', type: 'text', required: true, max: 60 }, { name: 'value', label: 'Value', type: 'text', required: true, max: 160 }] },
      ] },
      { title: 'Settings', aside: true, fields: [
        slug('title'),
        { name: 'category_id', label: 'Category', type: 'select', source: { table: 'project_categories', label: 'name' } },
        { name: 'layout', label: 'Page layout', type: 'select', options: [{ value: 'A', label: 'Layout A: text beside tall images' }, { value: 'B', label: 'Layout B: full-width masonry' }] },
        { name: 'is_featured', label: 'Feature on the homepage', type: 'switch' },
        order,
      ] },
      seo,
    ],
  },
  categories: {
    key: 'categories', table: 'project_categories', title: 'Project categories', singular: 'category', description: 'Filters on the projects page.', titleField: 'name', imageField: 'image_url', activeField: true, ordered: true,
    columns: [{ name: 'slug', label: 'Slug' }, { name: 'is_active', label: 'Visible', type: 'active' }],
    sections: [
      { title: 'Category', fields: [{ name: 'name', label: 'Name', type: 'text', required: true, max: 80, wide: true }, { name: 'description', label: 'Description', type: 'textarea', max: 500, wide: true, help: 'Shown under the filters when the category is chosen.' }, { name: 'image_url', label: 'Image', type: 'image' }] },
      { title: 'Settings', aside: true, fields: [slug('name'), order, active] },
    ],
  },
  blogs: {
    key: 'blogs', table: 'blogs', title: 'Blog posts', singular: 'post', description: 'Articles in the journal.', titleField: 'title', imageField: 'cover_image', publishable: true,
    select: '*,category:blog_categories(name)', publicPath: '/blog', preview: 'blog',
    columns: [{ name: 'category', label: 'Category', type: 'relation', from: 'name' }, { name: 'author', label: 'Author' }, { name: 'published_at', label: 'Date', type: 'date' }, { name: 'status', label: 'Status', type: 'status' }],
    sections: [
      { title: 'Article', fields: [
        { name: 'title', label: 'Title', type: 'text', required: true, wide: true }, { name: 'excerpt', label: 'Short description', type: 'textarea', max: 400, wide: true },
        { name: 'content', label: 'Article', type: 'richtext', wide: true },
      ] },
      { title: 'Featured image', fields: [{ name: 'cover_image', label: 'Image', type: 'image' }, { name: 'cover_alt', label: 'Image description', type: 'text', max: 300, help: 'Read aloud by screen readers.' }] },
      { title: 'Settings', aside: true, fields: [
        slug('title'), { name: 'category_id', label: 'Category', type: 'select', source: { table: 'blog_categories', label: 'name' } },
        { name: 'author', label: 'Author', type: 'text', max: 120 },
        { name: 'published_at', label: 'Published date', type: 'date', help: 'A future date keeps a published post hidden until then. Blank means now.' },
        { name: 'tags', label: 'Tags', type: 'checks', virtual: true, source: { table: 'blog_tags', label: 'name' } },
        { name: 'related_ids', label: 'Related articles', type: 'checks', source: { table: 'blogs', label: 'title' } },
      ] },
      seo,
    ],
  },
  'blog-categories': {
    key: 'blog-categories', table: 'blog_categories', title: 'Blog categories', singular: 'category', description: 'Group articles by subject.', titleField: 'name', ordered: true, columns: [{ name: 'slug', label: 'Slug' }],
    sections: [{ title: 'Category', fields: [{ name: 'name', label: 'Name', type: 'text', required: true, max: 80 }, slug('name'), { name: 'description', label: 'Description', type: 'textarea', max: 500, wide: true }, order] }],
  },
  'blog-tags': {
    key: 'blog-tags', table: 'blog_tags', title: 'Blog tags', singular: 'tag', description: 'Keywords that link articles together.', titleField: 'name', columns: [{ name: 'slug', label: 'Slug' }],
    sections: [{ title: 'Tag', fields: [{ name: 'name', label: 'Name', type: 'text', required: true, max: 60 }, slug('name')] }],
  },
  services: {
    key: 'services', table: 'services', title: 'Services', singular: 'service', description: 'Cards in the homepage services section.', titleField: 'title', imageField: 'image_url', activeField: true, ordered: true, columns: [{ name: 'summary', label: 'Summary' }, { name: 'is_active', label: 'Visible', type: 'active' }],
    sections: [
      { title: 'Service', fields: [{ name: 'title', label: 'Title', type: 'text', required: true, max: 120, wide: true }, { name: 'summary', label: 'Description', type: 'textarea', max: 400, wide: true }, { name: 'features', label: 'What is included', type: 'lines', wide: true, help: 'One item per line.' }, { name: 'image_url', label: 'Image', type: 'image' }] },
      { title: 'Settings', aside: true, fields: [slug('title'), order, active] },
    ],
  },
  testimonials: {
    key: 'testimonials', table: 'testimonials', title: 'Testimonials', singular: 'testimonial', description: 'Client reviews in the homepage slider.', titleField: 'client_name', imageField: 'photo_url', publishable: true, ordered: true, columns: [{ name: 'designation', label: 'Designation' }, { name: 'rating', label: 'Rating' }, { name: 'status', label: 'Status', type: 'status' }],
    sections: [
      { title: 'Review', fields: [{ name: 'client_name', label: 'Client name', type: 'text', required: true, max: 120 }, { name: 'designation', label: 'Designation', type: 'text' }, { name: 'headline', label: 'Headline', type: 'text', max: 120, wide: true }, { name: 'review', label: 'Review', type: 'textarea', required: true, max: 2000, wide: true }, { name: 'photo_url', label: 'Client photo', type: 'image' }] },
      { title: 'Settings', aside: true, fields: [{ name: 'rating', label: 'Rating', type: 'number', min: 1, max: 5, default: 5 }, order] },
    ],
  },
  team: {
    key: 'team', table: 'team_members', title: 'Team', singular: 'team member', description: 'People on the About page.', titleField: 'name', imageField: 'photo_url', publishable: true, ordered: true, columns: [{ name: 'designation', label: 'Designation' }, { name: 'status', label: 'Status', type: 'status' }],
    sections: [
      { title: 'Person', fields: [{ name: 'name', label: 'Name', type: 'text', required: true, max: 120 }, { name: 'designation', label: 'Designation', type: 'text' }, { name: 'bio', label: 'Biography', type: 'textarea', max: 1500, wide: true }, { name: 'photo_url', label: 'Profile image', type: 'image' }] },
      { title: 'Links and order', aside: true, fields: [{ name: 'instagram_url', label: 'Instagram', type: 'link' }, { name: 'linkedin_url', label: 'LinkedIn', type: 'link' }, { name: 'facebook_url', label: 'Facebook', type: 'link' }, order] },
    ],
  },
  navigation: {
    key: 'navigation', table: 'navigation', title: 'Navigation', singular: 'menu item', description: 'Links in the header and footer.', roles: ['super_admin', 'admin'], titleField: 'label', activeField: true, ordered: true, columns: [{ name: 'href', label: 'Link' }, { name: 'is_active', label: 'Visible', type: 'active' }],
    sections: [{ title: 'Menu item', fields: [{ name: 'label', label: 'Label', type: 'text', required: true, max: 60 }, { name: 'href', label: 'Link', type: 'link', required: true, help: 'For example /about or https://…' }, order, active] }],
  },
};
export const getResource = (key: string): Resource | undefined => (Object.hasOwn(RESOURCES, key) ? RESOURCES[key] : undefined);
