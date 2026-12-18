import type { Field, Section } from '@/lib/admin/fields';

export type PageSlug = 'home' | 'about' | 'projects' | 'blog' | 'contact';

const t = (name: string, label: string, extra: Partial<Field> = {}): Field => ({ name, label, type: 'text', ...extra });
const area = (name: string, label: string, extra: Partial<Field> = {}): Field => ({ name, label, type: 'textarea', wide: true, ...extra });
const image = (name: string, label: string): Field => ({ name, label, type: 'image' });
const button = (prefix: string): Field[] => [t(`${prefix}_label`, 'Button label', { max: 40 }), { name: `${prefix}_href`, label: 'Button link', type: 'link' }];
const PARAGRAPHS = 'Leave an empty line between paragraphs.';
const ICONS = [['ruler', 'Pencil and ruler'], ['briefcase', 'Briefcase'], ['map', 'Map pin'], ['compass', 'Drafting compass'], ['building', 'Building'], ['sofa', 'Sofa'], ['light', 'Light bulb'], ['leaf', 'Leaf'], ['measure', 'Measure']].map(([value, label]) => ({ value, label }));
const iconItems = (name: string, label: string): Field => ({ name, label, type: 'list', itemLabel: 'item', wide: true, max: 6, fields: [{ name: 'icon', label: 'Icon', type: 'select', options: ICONS }, t('title', 'Title', { required: true, max: 60 }), area('text', 'Text', { max: 300 })] });

const meta: Section = {
  title: 'Page details', aside: true,
  fields: [t('title', 'Page name', { required: true, max: 80, wide: true }), t('seo_title', 'SEO title', { max: 70, wide: true }), area('seo_description', 'SEO description', { max: 200, help: 'About 155 characters.' })],
};
const cta: Section = { title: 'Closing call to action', fields: [t('cta_heading', 'Heading', { wide: true }), area('cta_text', 'Text', { max: 400 }), ...button('cta_button'), image('cta_image', 'Background image')] };

export const PAGE_SECTIONS: Record<PageSlug, Section[]> = {
  home: [
    { title: 'Hero slider', description: 'The first slide is what visitors see first.', fields: [{ name: 'hero_slides', label: 'Slides', type: 'list', itemLabel: 'slide', wide: true, max: 8, fields: [t('heading', 'Heading', { required: true, max: 40 }), image('image', 'Image'), area('subtitle', 'Subtitle', { max: 240 }), t('primary_label', 'First button label', { max: 40 }), { name: 'primary_href', label: 'First button link', type: 'link' }, t('secondary_label', 'Second button label', { max: 40 }), { name: 'secondary_href', label: 'Second button link', type: 'link' }] }] },
    { title: 'Studio introduction', fields: [t('intro_heading', 'Heading', { wide: true }), area('intro_lead', 'Opening sentence', { max: 400 }), area('intro_body', 'Text', { help: PARAGRAPHS }), ...button('intro_button'), image('intro_image', 'Image')] },
    { title: 'Process', fields: [iconItems('approach_items', 'Cards'), t('approach_heading', 'Heading', { wide: true }), area('approach_text', 'Text')] },
    { title: 'Expertise', fields: [t('expertise_heading', 'Heading', { max: 60 }), image('expertise_image', 'Background image'), { name: 'expertise_columns', label: 'Columns', type: 'list', itemLabel: 'column', wide: true, max: 3, fields: [t('title', 'Title', { required: true, max: 60 }), area('lines', 'Lines', { help: 'One per line: Name | detail' })] }, ...button('expertise_button')] },
    { title: 'Section headings', fields: [t('services_heading', 'Services heading', { wide: true }), area('services_text', 'Services text', { max: 600 }), t('featured_heading', 'Featured projects heading', { max: 60 }), image('testimonials_image', 'Testimonials background'), t('portfolio_heading', 'Portfolio heading', { max: 60, wide: true }), area('portfolio_text', 'Portfolio text', { max: 600 }), t('journal_heading', 'Journal heading', { max: 60, wide: true }), area('journal_text', 'Journal text', { max: 600 })] },
    { title: 'Statement', fields: [t('statement_heading', 'Heading', { wide: true }), area('statement_text', 'Text', { max: 600 }), image('statement_image', 'Background image')] },
    cta, meta,
  ],
  about: [
    { title: 'Hero', fields: [t('hero_title', 'Heading', { max: 60 }), image('hero_image', 'Image')] },
    { title: 'Brand story', fields: [iconItems('pillars', 'Pillars'), t('story_heading', 'Heading', { wide: true }), area('story_lead', 'Opening sentence', { max: 400 }), area('story_body', 'Text', { help: PARAGRAPHS }), ...button('story_button')] },
    { title: 'What guides our work', fields: [t('split_heading', 'Heading', { wide: true }), area('split_text', 'Text', { max: 800 }), area('split_points', 'Points', { help: 'One per line.' }), image('split_image', 'Image')] },
    { title: 'Figures', fields: [{ name: 'stats', label: 'Figures', type: 'list', itemLabel: 'figure', wide: true, max: 4, fields: [t('value', 'Number', { required: true, max: 12 }), t('label', 'Label', { required: true, max: 60 })] }] },
    { title: 'Mission, vision and philosophy', fields: [t('mission_title', 'Mission heading', { wide: true }), area('mission_text', 'Mission text', { max: 600 }), t('vision_title', 'Vision heading', { wide: true }), area('vision_text', 'Vision text', { max: 600 }), t('philosophy_title', 'Philosophy heading', { wide: true }), area('philosophy_text', 'Philosophy text', { max: 600 })] },
    { title: 'Team section', fields: [t('team_heading', 'Heading', { wide: true }), area('team_text', 'Text', { max: 600 })] },
    cta, meta,
  ],
  projects: [{ title: 'Header', fields: [t('hero_title', 'Heading', { max: 60, wide: true }), area('intro', 'Introduction', { max: 600 })] }, meta],
  blog: [{ title: 'Hero', fields: [t('hero_title', 'Heading', { max: 60 }), image('hero_image', 'Image')] }, meta],
  contact: [
    { title: 'Hero', fields: [t('hero_title', 'Heading', { max: 60 }), image('hero_image', 'Image'), area('intro', 'Introduction', { max: 800 })] },
    { title: 'Contact details', fields: [t('details_heading', 'Heading', { wide: true }), { name: 'offices', label: 'Locations', type: 'list', itemLabel: 'location', wide: true, max: 6, fields: [t('name', 'Name', { required: true, max: 60 }), t('address', 'Address'), { name: 'email', label: 'Email', type: 'email' }, t('phone', 'Phone', { max: 40 })] }, t('map_query', 'Map location', { wide: true, help: 'The address or place to show on the map. Leave blank to hide it.' })] },
    { title: 'Form', fields: [t('form_heading', 'Heading'), t('form_text', 'Note'), area('project_types', 'Project types', { help: 'One per line.' }), area('budget_ranges', 'Budget ranges', { help: 'One per line.' }), area('success_message', 'Thank-you message', { max: 400 })] },
    meta,
  ],
};
export const PAGE_LABELS: Record<PageSlug, { title: string; path: string; text: string }> = {
  home: { title: 'Homepage', path: '/', text: 'Hero slides, introduction, process, expertise and call to action.' },
  about: { title: 'About', path: '/about', text: 'Story, values, figures, mission and team heading.' },
  projects: { title: 'Projects', path: '/projects', text: 'Heading and introduction above the portfolio.' },
  blog: { title: 'Journal', path: '/blog', text: 'Heading and hero image of the blog.' },
  contact: { title: 'Contact', path: '/contact', text: 'Locations, map, form options and thank-you message.' },
};

export const SETTINGS_SECTIONS: Section[] = [
  { title: 'Brand', fields: [t('studio_name', 'Studio name', { required: true, max: 80 }), t('logo_text', 'Logo text', { max: 30, help: 'Used when there is no logo image.' }), { ...image('logo_url', 'Logo image'), help: 'A transparent PNG that reads on both dark photographs and white.' }, { ...image('favicon_url', 'Favicon'), help: 'A square PNG, at least 64 × 64.' }] },
  { title: 'Contact', fields: [{ name: 'email', label: 'Email', type: 'email' }, t('phone', 'Phone', { max: 40 }), t('address', 'Address', { wide: true, max: 300 }), t('opening_hours', 'Opening hours'), { name: 'maps_url', label: 'Google Maps link', type: 'link' }] },
  { title: 'Social media', description: 'Blank links are hidden.', fields: [{ name: 'instagram_url', label: 'Instagram', type: 'link' }, { name: 'facebook_url', label: 'Facebook', type: 'link' }, { name: 'pinterest_url', label: 'Pinterest', type: 'link' }, { name: 'linkedin_url', label: 'LinkedIn', type: 'link' }] },
  { title: 'Header and footer', fields: [t('header_cta_label', 'Header button label', { max: 40 }), { name: 'header_cta_href', label: 'Header button link', type: 'link' }, area('footer_tagline', 'Footer wordmark', { max: 120, help: 'Line breaks are kept.' }), t('footer_text', 'Footer text', { wide: true, max: 300 }), t('copyright_text', 'Copyright', { wide: true, help: '{year} becomes the current year.' })] },
  { title: 'Search and sharing defaults', fields: [t('seo_title', 'Site title', { max: 70, wide: true }), area('seo_description', 'Site description', { max: 200 }), image('seo_image', 'Sharing image')] },
];
