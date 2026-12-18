-- TEJ DESIGN STUDIO — roles, row level security, storage, public RPC

-- Role lookup. SECURITY DEFINER so policies on profiles do not recurse.
create function private.has_role(allowed public.user_role[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.is_active and p.role = any (allowed)
  )
$$;
create function private.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role(array['super_admin','admin','editor']::public.user_role[])
$$;
create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role(array['super_admin','admin']::public.user_role[])
$$;
create function private.is_super_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role(array['super_admin']::public.user_role[])
$$;
revoke all on all functions in schema private from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.has_role(public.user_role[]), private.is_staff(), private.is_admin(), private.is_super_admin()
  to anon, authenticated;

-- Explicit table privileges: RLS then narrows the rows.
revoke all on all tables in schema public from anon, authenticated;
grant select on public.projects, public.project_categories, public.project_images, public.services, public.blogs,
  public.blog_categories, public.blog_tags, public.blog_post_tags, public.testimonials, public.team_members,
  public.pages, public.site_settings, public.navigation to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke insert, update, delete on public.activity_logs from authenticated;
revoke insert, delete on public.profiles, public.enquiries from authenticated;
grant delete on public.enquiries to authenticated;

do $$
declare t text;
begin
  foreach t in array array['profiles','media','project_categories','projects','project_images','services',
    'blog_categories','blog_tags','blogs','blog_post_tags','testimonials','team_members','enquiries',
    'enquiry_notes','pages','site_settings','navigation','activity_logs'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;

  -- Staff can read every content row (drafts included), create and edit; only admins delete.
  foreach t in array array['media','project_categories','projects','services','blog_categories','blog_tags',
    'blogs','testimonials','team_members'] loop
    execute format('create policy "staff read" on public.%I for select to authenticated using ((select private.is_staff()))', t);
    execute format('create policy "staff insert" on public.%I for insert to authenticated with check ((select private.is_staff()))', t);
    execute format('create policy "staff update" on public.%I for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()))', t);
    execute format('create policy "admin delete" on public.%I for delete to authenticated using ((select private.is_admin()))', t);
  end loop;

  -- Child rows are replaced when their parent is edited, so editors may delete them.
  foreach t in array array['project_images','blog_post_tags'] loop
    execute format('create policy "staff all" on public.%I for all to authenticated using ((select private.is_staff())) with check ((select private.is_staff()))', t);
  end loop;

  -- Site-wide configuration is admin only.
  foreach t in array array['pages','site_settings','navigation'] loop
    execute format('create policy "admin insert" on public.%I for insert to authenticated with check ((select private.is_admin()))', t);
    execute format('create policy "admin update" on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
    execute format('create policy "admin delete" on public.%I for delete to authenticated using ((select private.is_admin()))', t);
    execute format('create policy "staff read" on public.%I for select to authenticated using ((select private.is_staff()))', t);
  end loop;
end $$;

-- Public (and signed-in visitor) reads: published / active rows only --------
create policy "public read" on public.projects for select to anon, authenticated using (status = 'published');
create policy "public read" on public.blogs for select to anon, authenticated using (status = 'published' and published_at <= now());
create policy "public read" on public.testimonials for select to anon, authenticated using (status = 'published');
create policy "public read" on public.team_members for select to anon, authenticated using (status = 'published');
create policy "public read" on public.pages for select to anon, authenticated using (status = 'published');
create policy "public read" on public.services for select to anon, authenticated using (is_active);
create policy "public read" on public.project_categories for select to anon, authenticated using (is_active);
create policy "public read" on public.navigation for select to anon, authenticated using (is_active);
create policy "public read" on public.blog_categories for select to anon, authenticated using (true);
create policy "public read" on public.blog_tags for select to anon, authenticated using (true);
create policy "public read" on public.site_settings for select to anon, authenticated using (true);
create policy "public read" on public.project_images for select to anon, authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.status = 'published'));
create policy "public read" on public.blog_post_tags for select to anon, authenticated
  using (exists (select 1 from public.blogs b where b.id = blog_id and b.status = 'published' and b.published_at <= now()));

-- Profiles ------------------------------------------------------------------
create policy "read own or super admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_super_admin()));
create policy "super admin update" on public.profiles for update to authenticated
  using ((select private.is_super_admin())) with check ((select private.is_super_admin()));

-- The last active super admin can never be demoted or deactivated.
create function private.protect_last_super_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'super_admin' and old.is_active and (new.role <> 'super_admin' or not new.is_active) then
    perform pg_advisory_xact_lock(727201);
    if not exists (select 1 from public.profiles where id <> old.id and role = 'super_admin' and is_active) then
      raise exception 'At least one active super admin is required';
    end if;
  end if;
  return new;
end $$;
create trigger protect_last_super_admin before update on public.profiles
  for each row execute function private.protect_last_super_admin();

-- Enquiries: admins only. Visitors submit through the RPC below -------------
create policy "admin read" on public.enquiries for select to authenticated using ((select private.is_admin()));
create policy "admin update" on public.enquiries for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin delete" on public.enquiries for delete to authenticated using ((select private.is_admin()));
create policy "admin read" on public.enquiry_notes for select to authenticated using ((select private.is_admin()));
create policy "admin insert" on public.enquiry_notes for insert to authenticated
  with check ((select private.is_admin()) and author_id = (select auth.uid()));
create policy "admin delete" on public.enquiry_notes for delete to authenticated using ((select private.is_admin()));

create policy "super admin read" on public.activity_logs for select to authenticated using ((select private.is_super_admin()));

create function public.submit_enquiry(
  p_name text, p_email text, p_phone text, p_project_type text, p_budget_range text, p_message text, p_ip_hash text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  -- Serialise so concurrent requests cannot slip past the limits.
  perform pg_advisory_xact_lock(727202);
  if (select count(*) from public.enquiries where email = lower(trim(p_email)) and created_at > now() - interval '1 hour') >= 3
     or (p_ip_hash is not null and (select count(*) from public.enquiries where ip_hash = p_ip_hash and created_at > now() - interval '1 hour') >= 5)
     or (select count(*) from public.enquiries where created_at > now() - interval '1 hour') >= 100 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  insert into public.enquiries (name, email, phone, project_type, budget_range, message, ip_hash)
  values (trim(p_name), lower(trim(p_email)), trim(coalesce(p_phone, '')), trim(coalesce(p_project_type, '')),
          trim(coalesce(p_budget_range, '')), trim(p_message), left(p_ip_hash, 64))
  returning id into new_id;
  return new_id;
end $$;
revoke all on function public.submit_enquiry(text, text, text, text, text, text, text) from public;
grant execute on function public.submit_enquiry(text, text, text, text, text, text, text) to anon, authenticated;

-- Replacing child rows atomically (runs as the caller, so RLS still applies) -
create function public.replace_project_images(p_project_id uuid, p_images jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.project_images where project_id = p_project_id;
  insert into public.project_images (project_id, url, alt_text, caption, sort_order)
  select p_project_id, i.value ->> 'url', coalesce(i.value ->> 'alt_text', ''), coalesce(i.value ->> 'caption', ''), i.ordinality::int
  from jsonb_array_elements(p_images) with ordinality i;
end $$;
create function public.replace_blog_tags(p_blog_id uuid, p_tag_ids uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.blog_post_tags where blog_id = p_blog_id;
  insert into public.blog_post_tags (blog_id, tag_id) select distinct p_blog_id, t from unnest(p_tag_ids) t;
end $$;
revoke all on function public.replace_project_images(uuid, jsonb), public.replace_blog_tags(uuid, uuid[]) from public, anon;
grant execute on function public.replace_project_images(uuid, jsonb), public.replace_blog_tags(uuid, uuid[]) to authenticated;

-- Activity log is written by triggers, so it cannot be skipped or forged ----
create function private.log_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r jsonb; uid uuid := (select auth.uid());
begin
  if uid is null then return null; end if;
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  insert into public.activity_logs (actor_id, actor_email, action, entity, entity_id, summary)
  values (uid, coalesce((select email from public.profiles where id = uid), ''), lower(tg_op), tg_table_name, (r ->> 'id')::uuid,
    left(coalesce(r ->> 'title', r ->> 'name', r ->> 'client_name', r ->> 'label', r ->> 'file_name', r ->> 'studio_name', r ->> 'email', ''), 200));
  return null;
end $$;
do $$
declare t text;
begin
  foreach t in array array['profiles','media','project_categories','projects','services','blog_categories','blog_tags',
    'blogs','testimonials','team_members','enquiries','pages','site_settings','navigation'] loop
    execute format('create trigger log_activity after insert or update or delete on public.%I for each row execute function private.log_activity()', t);
  end loop;
end $$;

-- Storage -------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/jpeg','image/png','image/webp','image/avif','image/gif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "media staff read" on storage.objects for select to authenticated using (bucket_id = 'media' and (select private.is_staff()));
create policy "media staff upload" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select private.is_staff()));
create policy "media admin delete" on storage.objects for delete to authenticated using (bucket_id = 'media' and (select private.is_admin()));
