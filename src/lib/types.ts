export type Role = 'super_admin' | 'admin' | 'editor';
export type PublishStatus = 'draft' | 'published';
export type ProjectLayout = 'A' | 'B';
export type EnquiryStatus = 'new' | 'contacted' | 'in_progress' | 'completed' | 'archived';

type Base = { id: string; created_at: string; updated_at: string };
type Demo = { is_demo: boolean };

export type Profile = Base & { email: string; full_name: string; role: Role; is_active: boolean };
export type Category = Base & Demo & { name: string; slug: string; description: string; image_url: string | null; sort_order: number; is_active: boolean };
export type Specification = { label: string; value: string };
export type ProjectImage = { id: string; url: string; alt_text: string; caption: string; sort_order: number };
export type Project = Base & Demo & {
  title: string; slug: string; tagline: string; description: string; content: string;
  category_id: string | null; location: string; client: string; area: string; completion_date: string | null;
  specifications: Specification[]; cover_image: string | null; cover_alt: string; layout: ProjectLayout;
  is_featured: boolean; sort_order: number; status: PublishStatus; published_at: string | null;
  seo_title: string; seo_description: string;
};
export type ProjectCard = Pick<Project, 'id' | 'title' | 'slug' | 'cover_image' | 'cover_alt' | 'is_featured' | 'location'> & { category: Pick<Category, 'name' | 'slug'> | null };
export type ProjectDetail = Project & { category: Pick<Category, 'name' | 'slug'> | null; images: ProjectImage[] };
export type Service = Base & Demo & { title: string; slug: string; summary: string; features: string[]; image_url: string | null; sort_order: number; is_active: boolean };
export type BlogCategory = Base & Demo & { name: string; slug: string; description: string; sort_order: number };
export type BlogTag = Base & Demo & { name: string; slug: string };
export type Blog = Base & Demo & {
  title: string; slug: string; excerpt: string; content: string; cover_image: string | null; cover_alt: string;
  category_id: string | null; author: string; related_ids: string[]; status: PublishStatus; published_at: string | null;
  seo_title: string; seo_description: string;
};
export type BlogCard = Pick<Blog, 'id' | 'title' | 'slug' | 'excerpt' | 'cover_image' | 'cover_alt' | 'author' | 'published_at'> & { category: Pick<BlogCategory, 'name' | 'slug'> | null };
export type BlogDetail = Blog & { category: Pick<BlogCategory, 'name' | 'slug'> | null; tags: Pick<BlogTag, 'id' | 'name' | 'slug'>[] };
export type Testimonial = Base & Demo & { client_name: string; designation: string; headline: string; review: string; photo_url: string | null; rating: number; sort_order: number; status: PublishStatus };
export type TeamMember = Base & Demo & { name: string; designation: string; bio: string; photo_url: string | null; instagram_url: string; linkedin_url: string; facebook_url: string; sort_order: number; status: PublishStatus };
export type Enquiry = Base & Demo & { name: string; email: string; phone: string; project_type: string; budget_range: string; message: string; status: EnquiryStatus };
export type EnquiryNote = Base & { enquiry_id: string; author_name: string; note: string };
export type Media = Base & Demo & { url: string; storage_path: string | null; file_name: string; alt_text: string; mime_type: string; size_bytes: number; width: number | null; height: number | null };
export type NavItem = Base & { label: string; href: string; sort_order: number; is_active: boolean };
export type ActivityLog = { id: string; actor_email: string; action: string; entity: string; summary: string; created_at: string };
export type SiteSettings = Base & {
  studio_name: string; logo_text: string; logo_url: string | null; favicon_url: string | null; email: string; phone: string; address: string;
  opening_hours: string; maps_url: string; instagram_url: string; facebook_url: string; pinterest_url: string; linkedin_url: string;
  footer_tagline: string; footer_text: string; copyright_text: string; header_cta_label: string; header_cta_href: string;
  seo_title: string; seo_description: string; seo_image: string | null;
};

export type IconItem = { icon: string; title: string; text: string };
export type HeroSlide = { heading: string; subtitle: string; image: string; primary_label: string; primary_href: string; secondary_label: string; secondary_href: string };
/** Page copy is stored as JSON. Every key is optional so a cleared field never breaks a page. */
export type HomeContent = Partial<{
  hero_slides: HeroSlide[]; approach_items: IconItem[]; expertise_columns: { title: string; lines: string }[];
} & Record<'intro_heading' | 'intro_lead' | 'intro_body' | 'intro_button_label' | 'intro_button_href' | 'intro_image' | 'approach_heading' | 'approach_text'
  | 'expertise_heading' | 'expertise_image' | 'expertise_button_label' | 'expertise_button_href' | 'services_heading' | 'services_text' | 'featured_heading'
  | 'statement_heading' | 'statement_text' | 'statement_image' | 'testimonials_image' | 'portfolio_heading' | 'portfolio_text' | 'journal_heading' | 'journal_text'
  | 'cta_heading' | 'cta_text' | 'cta_button_label' | 'cta_button_href' | 'cta_image', string>>;
export type AboutContent = Partial<{ pillars: IconItem[]; stats: { value: string; label: string }[] } & Record<'hero_title' | 'hero_image' | 'story_heading' | 'story_lead'
  | 'story_body' | 'story_button_label' | 'story_button_href' | 'split_heading' | 'split_text' | 'split_points' | 'split_image' | 'mission_title' | 'mission_text'
  | 'vision_title' | 'vision_text' | 'philosophy_title' | 'philosophy_text' | 'team_heading' | 'team_text' | 'cta_heading' | 'cta_text' | 'cta_button_label' | 'cta_button_href' | 'cta_image', string>>;
export type ContactContent = Partial<{ offices: { name: string; address: string; email: string; phone: string }[] } & Record<'hero_title' | 'hero_image' | 'intro'
  | 'details_heading' | 'map_query' | 'form_heading' | 'form_text' | 'project_types' | 'budget_ranges' | 'success_message', string>>;
export type SimpleContent = Partial<Record<'hero_title' | 'hero_image' | 'intro', string>>;
export type PageContentMap = { home: HomeContent; about: AboutContent; contact: ContactContent; projects: SimpleContent; blog: SimpleContent };
export type PageRow<C = Record<string, unknown>> = Base & { slug: string; title: string; content: C; seo_title: string; seo_description: string; status: PublishStatus };
