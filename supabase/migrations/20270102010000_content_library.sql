-- Content library, milestones 2 to 4: finding footage, client permission, posts and results.
--
-- As with media_assets, only the server (service role) touches these tables and
-- the API routes decide who may see what. The rules that must never be skipped
-- (approval, client permission, nothing changed after approval) are enforced by
-- triggers here, so a mistake in the app cannot get around them.

-- ---------------------------------------------------------------- footage

alter table public.media_assets
  add column if not exists stage text not null default 'other'
    check (stage in ('before', 'during', 'after', 'final', 'other')),
  add column if not exists tags text[] not null default '{}',
  add column if not exists duration_ms integer check (duration_ms > 0),
  add column if not exists width integer check (width > 0),
  add column if not exists height integer check (height > 0),
  add column if not exists thumb_key text,
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by uuid references auth.users(id) on delete set null,
  -- Set once the stored files of a deleted item are gone.
  add column if not exists purged_at timestamptz;

alter table public.media_assets drop constraint if exists media_assets_status_check;
alter table public.media_assets add constraint media_assets_status_check
  check (status in ('uploading', 'ready', 'aborted', 'deleted'));

-- ---------------------------------------------------------------- client permission

-- No row means no permission: footage of a job stays private until an admin records a yes.
create table if not exists public.job_media_consent (
  job_id uuid primary key references public.jobs(id) on delete cascade,
  allowed boolean not null default false,
  note text,
  set_by uuid references auth.users(id) on delete set null,
  set_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- posts

create table if not exists public.content_posts (
  id uuid primary key default gen_random_uuid(),
  -- app: written here. zernio: scheduled directly in Zernio. outside: posted on the platform itself.
  origin text not null default 'app' check (origin in ('app', 'zernio', 'outside')),
  status text not null default 'draft' check (status in (
    'draft', 'in_review', 'changes_requested',
    'sending', 'scheduled', 'publishing', 'published', 'partial', 'failed', 'cancelled'
  )),
  -- Goes up with every edit. An approval names the version it approves.
  version integer not null default 1,
  title text not null default '',
  caption text not null default '',
  -- [{ "platform": "tiktok", "accountId": "...", "caption": null, "options": {} }]
  platforms jsonb not null default '[]',
  -- What gets posted, in order: one video, or up to ten photos.
  media_ids uuid[] not null default '{}',
  -- The footage it was made from.
  source_ids uuid[] not null default '{}',
  cover_asset_id uuid references public.media_assets(id),
  cover_ms integer check (cover_ms >= 0),
  -- An admin's word that footage without a job link shows no client's property.
  no_client_footage boolean not null default false,
  -- Null means as soon as it is approved.
  scheduled_for timestamptz,
  review_note text,
  created_by uuid references auth.users(id) on delete set null,
  submitted_by uuid references auth.users(id) on delete set null,
  submitted_at timestamptz,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  -- New for every approval. Zernio stores it as the post's external id and as
  -- the idempotency key, so one approval can create at most one post.
  send_key uuid unique,
  send_payload jsonb,
  sending_started_at timestamptz,
  zernio_post_id text unique,
  -- platform:id of a post made outside Zernio, so importing it twice finds the same row.
  outside_key text unique,
  published_at timestamptz,
  thumbnail_url text,
  last_error text,
  failure_alerted_at timestamptz,
  synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists content_posts_status_idx on public.content_posts (status);
create index if not exists content_posts_scheduled_idx on public.content_posts (scheduled_for);
create index if not exists content_posts_published_idx on public.content_posts (published_at desc);
create index if not exists content_posts_media_idx on public.content_posts using gin (media_ids);
create index if not exists content_posts_sources_idx on public.content_posts using gin (source_ids);

-- One row per platform a post goes to, with its link, its error and its numbers.
create table if not exists public.content_post_targets (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.content_posts(id) on delete cascade,
  platform text not null,
  account_id text not null,
  -- As Zernio reports it: pending, processing, uploading, published, failed or cancelled.
  status text not null default 'pending',
  platform_post_id text,
  url text,
  published_at timestamptz,
  removed_at timestamptz,
  error text,
  metrics jsonb,
  metrics_synced_at timestamptz,
  unique (post_id, account_id)
);

create index if not exists content_post_targets_platform_post_idx
  on public.content_post_targets (platform, platform_post_id);

-- A single row: when the last exchange with Zernio ran, so several open pages never run it at once.
create table if not exists public.content_sync (
  id boolean primary key default true check (id),
  started_at timestamptz,
  finished_at timestamptz,
  last_event_at timestamptz,
  error text
);
insert into public.content_sync (id) values (true) on conflict do nothing;

-- ---------------------------------------------------------------- rules

-- Why the footage of a post may not be used, or null when it may. The chosen clips
-- say where the footage comes from; without any, the posted files do.
create or replace function public.footage_refusal(post public.content_posts)
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (
      select 'No client permission for ' || string_agg(distinct j.job_number, ', ')
      from public.media_assets a
      join public.jobs j on j.id = a.job_id
      left join public.job_media_consent c on c.job_id = a.job_id
      where a.id = any (post.media_ids || post.source_ids || post.cover_asset_id)
        and not coalesce(c.allowed, false)
    ),
    (
      select 'Some footage is not linked to a job'
      where not post.no_client_footage and exists (
        select 1 from public.media_assets a
        where a.job_id is null
          and a.id = any (
            case when cardinality(post.source_ids) > 0 then post.source_ids else post.media_ids end
            || post.cover_asset_id
          )
      )
    )
  );
$$;

-- Posts that would still go out although their footage may not be used any more.
create or replace function public.posts_to_stop()
returns table (id uuid, reason text)
language sql
stable
set search_path = ''
as $$
  select p.id, r.reason
  from public.content_posts p
  cross join lateral (select public.footage_refusal(p) as reason) r
  where p.origin = 'app' and p.status = 'scheduled' and p.zernio_post_id is not null and r.reason is not null;
$$;

create or replace function public.guard_content_post()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  edited boolean;
  approving boolean;
  footage uuid[];
  refusal text;
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' and new.origin is distinct from old.origin then
    raise exception 'A post keeps its origin';
  end if;
  if new.origin <> 'app' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.status not in ('draft', 'in_review') then
      raise exception 'A new post starts as a draft';
    end if;
    return new;
  end if;

  -- What was approved is what goes out, and an edit needs a new approval.
  edited := row(new.title, new.caption, new.platforms, new.media_ids, new.source_ids,
                new.cover_asset_id, new.cover_ms, new.no_client_footage)
    is distinct from
            row(old.title, old.caption, old.platforms, old.media_ids, old.source_ids,
                old.cover_asset_id, old.cover_ms, old.no_client_footage);
  if old.status = 'sending' or old.zernio_post_id is not null then
    if edited then
      raise exception 'Take the post back before changing it';
    end if;
  elsif edited or new.scheduled_for is distinct from old.scheduled_for then
    new.approved_by := null;
    new.approved_at := null;
    new.send_key := null;
    new.send_payload := null;
  end if;

  if new.status in ('scheduled', 'publishing', 'published', 'partial')
    and old.status <> 'sending' and old.zernio_post_id is null then
    raise exception 'This post was never approved';
  end if;

  approving := new.status = 'sending' and old.status <> 'sending';
  if approving and (
    new.approved_at is null or new.send_key is null or new.send_key is not distinct from old.send_key
    or not exists (select 1 from public.profiles p where p.id = new.approved_by and p.role = 'admin')
  ) then
    raise exception 'This post is not approved';
  end if;

  -- Checked when an approval starts the sending, and again whenever the sending resumes or is repeated.
  if approving
    or (new.sending_started_at is not null and new.sending_started_at is distinct from old.sending_started_at) then
    -- Locked, so a file cannot be deleted or a permission withdrawn halfway through.
    footage := new.media_ids || new.source_ids || new.cover_asset_id;
    perform 1 from public.media_assets a where a.id = any (footage) for share;
    perform 1 from public.job_media_consent c
      where c.job_id in (select a.job_id from public.media_assets a where a.id = any (footage))
      for share;

    -- Once Zernio has the post, it has the files too.
    if old.zernio_post_id is null and (cardinality(new.media_ids) = 0 or exists (
      select 1 from unnest(new.media_ids || new.cover_asset_id) as needed(id)
      left join public.media_assets a on a.id = needed.id
      where needed.id is not null and a.status is distinct from 'ready'
    )) then
      raise exception 'A file of this post is missing';
    end if;

    refusal := public.footage_refusal(new);
    if refusal is not null then
      raise exception '%', refusal;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists guard_content_post on public.content_posts;
create trigger guard_content_post
  before insert or update on public.content_posts
  for each row execute function public.guard_content_post();

-- A finished original is a fixed record: it can only be deleted, and only once
-- no unsent post needs the file.
create or replace function public.protect_ready_media_asset()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status in ('ready', 'deleted') and (
    (new.status is distinct from old.status and not (old.status = 'ready' and new.status = 'deleted'))
    or new.object_key is distinct from old.object_key
    or new.size_bytes is distinct from old.size_bytes
    or new.fingerprint is distinct from old.fingerprint
    or new.content_type is distinct from old.content_type
  ) then
    raise exception 'A finished original cannot be changed';
  end if;

  if old.status = 'ready' and new.status = 'deleted' and exists (
    select 1 from public.content_posts p
    where p.origin = 'app'
      and (old.id = any (p.media_ids) or p.cover_asset_id = old.id)
      and p.zernio_post_id is null
  ) then
    raise exception 'A post that has not gone out still uses this file';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------- search

-- Every word must appear somewhere: file name, tags, stage, job number, client,
-- address, service or uploader. "before SOB-1042" finds the before clips of that job.
create or replace function public.search_media_assets(
  p_words text[] default '{}',
  p_stage text default null,
  p_kind text default null,
  p_job_id uuid default null,
  p_uploaded_by uuid default null,
  p_ids uuid[] default null,
  p_unused_finals boolean default false,
  p_limit integer default 60,
  p_offset integer default 0
)
returns table (
  id uuid, original_filename text, content_type text, kind text, size_bytes bigint,
  stage text, tags text[], duration_ms integer, width integer, height integer, thumb_key text,
  created_at timestamptz, uploaded_by uuid, uploader_name text,
  job_id uuid, job_number text, job_date date, customer_name text, consent boolean,
  total bigint
)
language sql
stable
set search_path = ''
as $$
  select
    a.id, a.original_filename, a.content_type, a.kind, a.size_bytes,
    a.stage, a.tags, a.duration_ms, a.width, a.height, a.thumb_key,
    a.created_at, a.uploaded_by, u.full_name,
    a.job_id, j.job_number, j.scheduled_date,
    coalesce(nullif(c.company_name, ''), c.full_name),
    coalesce(m.allowed, false),
    count(*) over ()
  from public.media_assets a
  left join public.jobs j on j.id = a.job_id
  left join public.customers c on c.id = j.customer_id
  left join public.profiles u on u.id = a.uploaded_by
  left join public.job_media_consent m on m.job_id = a.job_id
  where a.status = 'ready'
    and (p_stage is null or a.stage = p_stage)
    and (p_kind is null or a.kind = p_kind)
    and (p_job_id is null or a.job_id = p_job_id)
    and (p_uploaded_by is null or a.uploaded_by = p_uploaded_by)
    and (p_ids is null or a.id = any (p_ids))
    and (not p_unused_finals or (a.stage = 'final' and not exists (
      select 1 from public.content_posts p where a.id = any (p.media_ids)
    )))
    and not exists (
      select 1 from unnest(p_words) as word
      where concat_ws(
        ' ', a.original_filename, a.stage, array_to_string(a.tags, ' '),
        j.job_number, c.full_name, c.company_name, j.address_line1, j.city,
        replace(j.service_type::text, '_', ' '), u.full_name
      ) not ilike '%' || replace(replace(replace(word, '\', '\\'), '%', '\%'), '_', '\_') || '%'
    )
  order by a.created_at desc, a.id
  limit least(greatest(p_limit, 1), 200)
  offset greatest(p_offset, 0);
$$;

revoke execute on function public.search_media_assets(text[], text, text, uuid, uuid, uuid[], boolean, integer, integer)
  from public, anon, authenticated;
grant execute on function public.search_media_assets(text[], text, text, uuid, uuid, uuid[], boolean, integer, integer)
  to service_role;

-- ---------------------------------------------------------------- access

-- Row level security with no policies: signed-in and anonymous clients get nothing.
alter table public.job_media_consent enable row level security;
alter table public.content_posts enable row level security;
alter table public.content_post_targets enable row level security;
alter table public.content_sync enable row level security;
revoke all on public.job_media_consent, public.content_posts, public.content_post_targets, public.content_sync
  from anon, authenticated;
grant all on public.job_media_consent, public.content_posts, public.content_post_targets, public.content_sync
  to service_role;
revoke execute on function public.footage_refusal(public.content_posts), public.posts_to_stop()
  from public, anon, authenticated;
grant execute on function public.footage_refusal(public.content_posts), public.posts_to_stop() to service_role;
