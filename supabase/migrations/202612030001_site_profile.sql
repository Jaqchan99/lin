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
alter table public.site_profile enable row level security;
drop policy if exists "public can read site profile" on public.site_profile;
create policy "public can read site profile" on public.site_profile for select to anon, authenticated using (true);
drop policy if exists "owner can update site profile" on public.site_profile;
create policy "owner can update site profile" on public.site_profile for update to authenticated using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner can initialize site profile" on public.site_profile;
create policy "owner can initialize site profile" on public.site_profile for insert to authenticated with check (public.is_owner());
drop trigger if exists site_profile_set_updated_at on public.site_profile;
create trigger site_profile_set_updated_at before update on public.site_profile for each row execute function public.set_updated_at();
