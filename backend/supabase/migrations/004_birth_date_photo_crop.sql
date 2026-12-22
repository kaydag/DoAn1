-- Keep the old age column for historical rows. Age alone cannot determine a birth date.
alter table public.profile_details
  add column birth_date date check (birth_date between date '1900-01-01' and (now() at time zone 'Asia/Ho_Chi_Minh')::date),
  add column avatar_crop jsonb check (jsonb_typeof(avatar_crop) = 'object'),
  add column cover_crop jsonb check (jsonb_typeof(cover_crop) = 'object');
