begin;

-- Personal details are separate from profiles, which is also read by learning features.
create table public.profile_details (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 100),
  age smallint check (age between 1 and 120),
  address text not null default '' check (char_length(address) <= 250),
  education text not null default '' check (char_length(education) <= 100),
  bio text not null default '' check (char_length(bio) <= 500),
  avatar_path text check (avatar_path ~ ('^' || user_id::text || '/avatar-[a-f0-9-]+[.]webp$')),
  cover_path text check (cover_path ~ ('^' || user_id::text || '/cover-[a-f0-9-]+[.]webp$'))
);

alter table public.profile_details enable row level security;
revoke all on public.profile_details from public, anon, authenticated;
grant select, insert, update on public.profile_details to authenticated;
create policy "Members manage only their own details" on public.profile_details
  for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Sync only the display name. Role and points are never taken from the browser.
create function public.sync_profile_display_name() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set display_name = new.display_name
    where id = new.user_id and display_name is distinct from new.display_name;
  return new;
end;
$$;
revoke all on function public.sync_profile_display_name() from public, anon, authenticated;
create trigger sync_display_name after insert or update of display_name on public.profile_details
  for each row execute function public.sync_profile_display_name();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-media', 'profile-media', false, 5242880, array['image/webp']);

create policy "Read own profile media" on storage.objects for select to authenticated
  using (bucket_id = 'profile-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Add own profile media" on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Remove own profile media" on storage.objects for delete to authenticated
  using (bucket_id = 'profile-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
commit;
