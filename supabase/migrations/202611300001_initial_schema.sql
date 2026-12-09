-- LIN Cocktail Archive
-- Initial domain schema, public image storage, and single-owner RLS.
-- This migration intentionally avoids a multi-tenant owner_id column. The
-- single LIN account is registered in owner_settings and enforced by RLS.

create extension if not exists pgcrypto;

create table if not exists public.owner_settings (
  id boolean primary key default true check (id = true),
  owner_user_id uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_profile (
  id boolean primary key default true check (id = true),
  display_name text not null default 'LIN',
  role text not null default 'Bartender / Mixologist',
  headline text not null default '一杯好酒，是味道、溫度與顏色的總和。',
  intro text not null default '我是 LIN，一位調酒師。把每一杯酒的顏色、杯型與裝飾，畫成一張水彩，再寫下它的配方。',
  about text not null default '這裡是我的個人作品集，也是一份持續增添的雞尾酒檔案。',
  experience text not null default '',
  focus text not null default '經典雞尾酒、水彩手繪酒款檔案',
  email text not null default '',
  instagram_url text not null default '',
  wechat text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.site_profile (id) values (true) on conflict (id) do nothing;

create table if not exists public.cocktails (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  name text not null,
  intro text not null default '',
  category text not null,
  method text[] not null default '{}',
  flavor jsonb not null default '[]'::jsonb,
  taste text,
  inspiration text,
  story text,
  featured boolean not null default false,
  title_variant text not null default 'bold',
  is_placeholder boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cocktails_slug_format
    check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint cocktails_title_variant_check
    check (title_variant in ('bold', 'light', 'serif', 'geometric')),
  constraint cocktails_flavor_array_check
    check (jsonb_typeof(flavor) = 'array')
);

create unique index if not exists cocktails_slug_unique
  on public.cocktails (slug);

create index if not exists cocktails_featured_idx
  on public.cocktails (featured)
  where featured = true;

create index if not exists cocktails_updated_at_idx
  on public.cocktails (updated_at desc);

create table if not exists public.cocktail_ingredients (
  id uuid primary key default gen_random_uuid(),
  cocktail_id uuid not null references public.cocktails(id) on delete cascade,
  position integer not null,
  -- Optional free-form quantity/unit text. An ingredient may have no measure.
  measure text,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cocktail_ingredients_position_positive
    check (position > 0),
  constraint cocktail_ingredients_name_not_empty
    check (length(trim(name)) > 0),
  constraint cocktail_ingredients_position_unique
    unique (cocktail_id, position)
);

create index if not exists cocktail_ingredients_cocktail_idx
  on public.cocktail_ingredients (cocktail_id, position);

create table if not exists public.cocktail_artworks (
  id uuid primary key default gen_random_uuid(),
  cocktail_id uuid not null references public.cocktails(id) on delete cascade,
  kind text not null,
  storage_path text not null unique,
  alt_text text,
  mime_type text not null,
  byte_size bigint,
  width integer,
  height integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cocktail_artworks_kind_check
    check (kind in ('original_photo', 'watercolor')),
  constraint cocktail_artworks_one_kind_per_cocktail
    unique (cocktail_id, kind)
);

create index if not exists cocktail_artworks_cocktail_idx
  on public.cocktail_artworks (cocktail_id);

create index if not exists cocktail_artworks_kind_idx
  on public.cocktail_artworks (kind);

create table if not exists public.cocktail_publications (
  id uuid primary key default gen_random_uuid(),
  cocktail_id uuid not null references public.cocktails(id) on delete cascade,
  status text not null default 'draft',
  published_at timestamptz,
  unpublished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cocktail_publications_status_check
    check (status in ('draft', 'published')),
  constraint cocktail_publications_one_per_cocktail
    unique (cocktail_id)
);

create index if not exists cocktail_publications_status_idx
  on public.cocktail_publications (status);

create index if not exists cocktail_publications_published_idx
  on public.cocktail_publications (published_at desc)
  where status = 'published';

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists owner_settings_set_updated_at on public.owner_settings;
create trigger owner_settings_set_updated_at
before update on public.owner_settings
for each row execute function public.set_updated_at();

drop trigger if exists cocktails_set_updated_at on public.cocktails;
create trigger cocktails_set_updated_at
before update on public.cocktails
for each row execute function public.set_updated_at();

drop trigger if exists cocktail_ingredients_set_updated_at on public.cocktail_ingredients;
create trigger cocktail_ingredients_set_updated_at
before update on public.cocktail_ingredients
for each row execute function public.set_updated_at();

drop trigger if exists cocktail_artworks_set_updated_at on public.cocktail_artworks;
create trigger cocktail_artworks_set_updated_at
before update on public.cocktail_artworks
for each row execute function public.set_updated_at();

drop trigger if exists cocktail_publications_set_updated_at on public.cocktail_publications;
create trigger cocktail_publications_set_updated_at
before update on public.cocktail_publications
for each row execute function public.set_updated_at();

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.owner_settings
    where owner_user_id = auth.uid()
  );
$$;

revoke all on function public.is_owner() from public;
grant execute on function public.is_owner() to authenticated;

alter table public.owner_settings enable row level security;
alter table public.site_profile enable row level security;
alter table public.cocktails enable row level security;
alter table public.cocktail_ingredients enable row level security;
alter table public.cocktail_artworks enable row level security;
alter table public.cocktail_publications enable row level security;

drop policy if exists "owner can read owner settings" on public.owner_settings;
create policy "owner can read owner settings"
on public.owner_settings
for select
to authenticated
using (auth.uid() = owner_user_id);

drop policy if exists "public can read site profile" on public.site_profile;
create policy "public can read site profile" on public.site_profile for select to anon, authenticated using (true);
drop policy if exists "owner can update site profile" on public.site_profile;
create policy "owner can update site profile" on public.site_profile for update to authenticated using (public.is_owner()) with check (public.is_owner());

drop trigger if exists site_profile_set_updated_at on public.site_profile;
create trigger site_profile_set_updated_at before update on public.site_profile for each row execute function public.set_updated_at();

drop policy if exists "public can read published cocktails" on public.cocktails;
create policy "public can read published cocktails"
on public.cocktails
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.cocktail_publications p
    where p.cocktail_id = cocktails.id
      and p.status = 'published'
  )
);

drop policy if exists "owner can read all cocktails" on public.cocktails;
create policy "owner can read all cocktails"
on public.cocktails
for select
to authenticated
using (public.is_owner());

drop policy if exists "owner can insert cocktails" on public.cocktails;
create policy "owner can insert cocktails"
on public.cocktails
for insert
to authenticated
with check (public.is_owner());

drop policy if exists "owner can update cocktails" on public.cocktails;
create policy "owner can update cocktails"
on public.cocktails
for update
to authenticated
using (public.is_owner())
with check (public.is_owner());

drop policy if exists "owner can delete cocktails" on public.cocktails;
create policy "owner can delete cocktails"
on public.cocktails
for delete
to authenticated
using (public.is_owner());

drop policy if exists "public can read ingredients of published cocktails" on public.cocktail_ingredients;
create policy "public can read ingredients of published cocktails"
on public.cocktail_ingredients
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.cocktail_publications p
    where p.cocktail_id = cocktail_ingredients.cocktail_id
      and p.status = 'published'
  )
);

drop policy if exists "owner can manage ingredients" on public.cocktail_ingredients;
create policy "owner can manage ingredients"
on public.cocktail_ingredients
for all
to authenticated
using (public.is_owner())
with check (public.is_owner());

drop policy if exists "public can read artworks of published cocktails" on public.cocktail_artworks;
create policy "public can read artworks of published cocktails"
on public.cocktail_artworks
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.cocktail_publications p
    where p.cocktail_id = cocktail_artworks.cocktail_id
      and p.status = 'published'
  )
);

drop policy if exists "owner can manage artworks" on public.cocktail_artworks;
create policy "owner can manage artworks"
on public.cocktail_artworks
for all
to authenticated
using (public.is_owner())
with check (public.is_owner());

drop policy if exists "public can read published publications" on public.cocktail_publications;
create policy "public can read published publications"
on public.cocktail_publications
for select
to anon, authenticated
using (status = 'published');

drop policy if exists "owner can read all publications" on public.cocktail_publications;
create policy "owner can read all publications"
on public.cocktail_publications
for select
to authenticated
using (public.is_owner());

drop policy if exists "owner can manage publications" on public.cocktail_publications;
create policy "owner can manage publications"
on public.cocktail_publications
for all
to authenticated
using (public.is_owner())
with check (public.is_owner());

insert into storage.buckets (id, name, public)
values ('cocktail-images', 'cocktail-images', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "public can read cocktail images" on storage.objects;
create policy "public can read cocktail images"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'cocktail-images');

drop policy if exists "owner can upload cocktail images" on storage.objects;
create policy "owner can upload cocktail images"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'cocktail-images'
  and public.is_owner()
);

drop policy if exists "owner can update cocktail images" on storage.objects;
create policy "owner can update cocktail images"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'cocktail-images'
  and public.is_owner()
)
with check (
  bucket_id = 'cocktail-images'
  and public.is_owner()
);

drop policy if exists "owner can delete cocktail images" on storage.objects;
create policy "owner can delete cocktail images"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'cocktail-images'
  and public.is_owner()
);
