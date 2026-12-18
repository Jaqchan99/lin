-- Allow more than one trusted Auth user to administer the studio.
-- Keep owner assignment restricted to trusted database administrators.

alter table public.owner_settings
  drop constraint if exists owner_settings_pkey,
  drop constraint if exists owner_settings_id_check;

alter table public.owner_settings
  add constraint owner_settings_pkey primary key (owner_user_id);
