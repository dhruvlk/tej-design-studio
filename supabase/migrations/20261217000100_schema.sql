-- TEJ DESIGN STUDIO — core schema
create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;

create type public.user_role as enum ('super_admin', 'admin', 'editor');
create type public.publish_status as enum ('draft', 'published');
create type public.project_layout as enum ('A', 'B');
create type public.enquiry_status as enum ('new', 'contacted', 'in_progress', 'completed', 'archived');

create function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- 1. profiles ---------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role public.user_role not null default 'editor',
  -- New accounts have no access until a super admin activates them.
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- 14. media (declared early: nothing depends on order) ----------------------
create table public.media (
  id uuid primary key default gen_random_uuid(),
  url text not null unique,
  storage_path text unique,               -- null for files bundled in /public
  file_name text not null,
  alt_text text not null default '',
  mime_type text not null default 'image/jpeg',
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  width integer,
  height integer,
  uploaded_by uuid references public.profiles (id) on delete set null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index media_created_idx on public.media (created_at desc);

-- 3. project_categories -----------------------------------------------------
create table public.project_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '',
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. projects ---------------------------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  tagline text not null default '',
  description text not null default '',
  content text not null default '',
  category_id uuid references public.project_categories (id) on delete set null,
  location text not null default '',
  client text not null default '',
  area text not null default '',
  completion_date date,
  specifications jsonb not null default '[]' check (jsonb_typeof(specifications) = 'array'),
  cover_image text,
  cover_alt text not null default '',
  layout public.project_layout not null default 'A',
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  status public.publish_status not null default 'draft',
  published_at timestamptz,
  seo_title text not null default '',
  seo_description text not null default '',
  is_demo boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_public_idx on public.projects (status, sort_order, completion_date desc);
create index projects_category_idx on public.projects (category_id);
create index projects_featured_idx on public.projects (is_featured) where is_featured;

-- 4. project_images ---------------------------------------------------------
create table public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  url text not null,
  alt_text text not null default '',
  caption text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index project_images_project_idx on public.project_images (project_id, sort_order);

-- 5. services ---------------------------------------------------------------
create table public.services (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  summary text not null default '',
  features text[] not null default '{}',
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index services_order_idx on public.services (is_active, sort_order);

-- 7. blog_categories / 8. blog_tags ----------------------------------------
create table public.blog_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '',
  sort_order integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.blog_tags (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. blogs ------------------------------------------------------------------
create table public.blogs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  excerpt text not null default '',
  content text not null default '',
  cover_image text,
  cover_alt text not null default '',
  category_id uuid references public.blog_categories (id) on delete set null,
  author text not null default '',
  related_ids uuid[] not null default '{}',
  status public.publish_status not null default 'draft',
  published_at timestamptz,
  seo_title text not null default '',
  seo_description text not null default '',
  is_demo boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index blogs_public_idx on public.blogs (status, published_at desc);
create index blogs_category_idx on public.blogs (category_id);

-- 9. blog_post_tags ---------------------------------------------------------
create table public.blog_post_tags (
  id uuid primary key default gen_random_uuid(),
  blog_id uuid not null references public.blogs (id) on delete cascade,
  tag_id uuid not null references public.blog_tags (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (blog_id, tag_id)
);
create index blog_post_tags_tag_idx on public.blog_post_tags (tag_id);

-- 10. testimonials ----------------------------------------------------------
create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  client_name text not null check (char_length(client_name) between 1 and 120),
  designation text not null default '',
  headline text not null default '',
  review text not null check (char_length(review) between 1 and 2000),
  photo_url text,
  rating smallint not null default 5 check (rating between 1 and 5),
  sort_order integer not null default 0,
  status public.publish_status not null default 'draft',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index testimonials_public_idx on public.testimonials (status, sort_order);

-- 11. team_members ----------------------------------------------------------
create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  designation text not null default '',
  bio text not null default '',
  photo_url text,
  instagram_url text not null default '',
  linkedin_url text not null default '',
  facebook_url text not null default '',
  sort_order integer not null default 0,
  status public.publish_status not null default 'draft',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index team_public_idx on public.team_members (status, sort_order);

-- 12. enquiries / 13. enquiry_notes ----------------------------------------
create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) <= 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text not null default '' check (char_length(phone) <= 40),
  project_type text not null default '' check (char_length(project_type) <= 80),
  budget_range text not null default '' check (char_length(budget_range) <= 80),
  message text not null check (char_length(message) between 10 and 5000),
  status public.enquiry_status not null default 'new',
  ip_hash text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index enquiries_status_idx on public.enquiries (status, created_at desc);
create index enquiries_email_idx on public.enquiries (email, created_at desc);

create table public.enquiry_notes (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.enquiries (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  author_name text not null default '',
  note text not null check (char_length(note) between 1 and 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index enquiry_notes_enquiry_idx on public.enquiry_notes (enquiry_id, created_at desc);

-- 15. pages -----------------------------------------------------------------
create table public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  content jsonb not null default '{}' check (jsonb_typeof(content) = 'object'),
  seo_title text not null default '',
  seo_description text not null default '',
  status public.publish_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 16. site_settings (single row) -------------------------------------------
create table public.site_settings (
  id uuid primary key default gen_random_uuid(),
  singleton boolean not null default true unique check (singleton),
  studio_name text not null default '',
  logo_text text not null default '',
  logo_url text,
  favicon_url text,
  email text not null default '',
  phone text not null default '',
  address text not null default '',
  opening_hours text not null default '',
  maps_url text not null default '',
  instagram_url text not null default '',
  facebook_url text not null default '',
  pinterest_url text not null default '',
  linkedin_url text not null default '',
  footer_tagline text not null default '',
  footer_text text not null default '',
  copyright_text text not null default '',
  header_cta_label text not null default '',
  header_cta_href text not null default '',
  seo_title text not null default '',
  seo_description text not null default '',
  seo_image text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 17. navigation ------------------------------------------------------------
create table public.navigation (
  id uuid primary key default gen_random_uuid(),
  label text not null check (char_length(label) between 1 and 60),
  href text not null check (href ~ '^(/|#|https?://|mailto:|tel:)'),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 18. activity_logs ---------------------------------------------------------
create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_email text not null default '',
  action text not null,
  entity text not null,
  entity_id uuid,
  summary text not null default '',
  created_at timestamptz not null default now()
);
create index activity_logs_created_idx on public.activity_logs (created_at desc);

do $$
declare t text;
begin
  foreach t in array array['profiles','media','project_categories','projects','project_images','services',
    'blog_categories','blog_tags','blogs','testimonials','team_members','enquiries','enquiry_notes',
    'pages','site_settings','navigation'] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function private.set_updated_at()', t);
  end loop;
end $$;
