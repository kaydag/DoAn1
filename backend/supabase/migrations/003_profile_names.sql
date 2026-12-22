-- Preserve legacy display names until the owner confirms the name split.
alter table public.profile_details
  add column first_name text,
  add column last_name text,
  add constraint profile_names_valid check (
    (first_name is null and last_name is null) or
    (first_name is not null and last_name is not null
      and char_length(btrim(first_name)) between 1 and 100
      and char_length(btrim(last_name)) between 1 and 100
      and display_name = btrim(last_name) || ' ' || btrim(first_name))
  );
