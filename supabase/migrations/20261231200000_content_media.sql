-- Content library, milestone 1: originals uploaded straight to private R2 storage.
--
-- The files live in R2. This table records what each object is, who uploaded it
-- and whether the upload finished. Only the server (service role) reads or
-- writes it; the API routes decide who may see what.

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  object_key text not null unique,
  original_filename text not null,
  content_type text not null,
  kind text not null check (kind in ('video', 'image')),
  size_bytes bigint not null check (size_bytes > 0),
  -- SHA-256 over the size and samples of the file, used to match a resumed upload.
  -- It is not a checksum of the whole file.
  fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  status text not null default 'uploading' check (status in ('uploading', 'ready', 'aborted')),
  upload_id text not null,
  part_size integer not null check (part_size >= 5242880),
  job_id uuid references public.jobs(id) on delete set null,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists media_assets_status_created_idx on public.media_assets (status, created_at desc);
create index if not exists media_assets_uploaded_by_idx on public.media_assets (uploaded_by);
create index if not exists media_assets_job_id_idx on public.media_assets (job_id);

-- One unfinished upload per person, file and job, so a resume never forks.
create unique index if not exists media_assets_one_open_upload_idx
  on public.media_assets (
    uploaded_by, fingerprint, size_bytes,
    coalesce(job_id, '00000000-0000-0000-0000-000000000000'::uuid)
  )
  where status = 'uploading';

-- A finished original is a fixed record: its file identity cannot be changed.
create or replace function public.protect_ready_media_asset()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'ready' and (
    new.status is distinct from old.status
    or new.object_key is distinct from old.object_key
    or new.size_bytes is distinct from old.size_bytes
    or new.fingerprint is distinct from old.fingerprint
    or new.content_type is distinct from old.content_type
  ) then
    raise exception 'A finished original cannot be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_ready_media_asset on public.media_assets;
create trigger protect_ready_media_asset
  before update on public.media_assets
  for each row execute function public.protect_ready_media_asset();

-- Row level security with no policies: signed-in and anonymous clients get nothing.
alter table public.media_assets enable row level security;
revoke all on public.media_assets from anon, authenticated;
grant all on public.media_assets to service_role;
