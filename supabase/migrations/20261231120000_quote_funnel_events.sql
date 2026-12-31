-- Quote form funnel events: which steps people see on the homepage quote form
-- and which multiple-choice answers they pick, keyed by a random session id.
-- Never holds names, phone numbers, emails, cities or typed text: the API route
-- (app/api/quote-events) accepts only fixed ids listed in lib/quote/events.ts.
--
-- Inserts come only from the server with the service role. Row level security is
-- on with no policies, and anon and authenticated have no table rights, so the
-- public keys can neither write nor read this table.

create table if not exists public.quote_funnel_events (
  id bigint generated always as identity primary key,
  session_id uuid not null,
  path text check (path in ('home', 'construction', 'pm', 'business')),
  event text not null check (event in ('step_view', 'answer')),
  step text not null check (char_length(step) <= 40),
  question text check (char_length(question) <= 40),
  answer text check (char_length(answer) <= 300),
  created_at timestamptz not null default now(),
  check (
    (event = 'step_view' and question is null and answer is null)
    or (event = 'answer' and question is not null and answer is not null)
  )
);

create index if not exists quote_funnel_events_created_at_idx on public.quote_funnel_events (created_at);
create index if not exists quote_funnel_events_session_idx on public.quote_funnel_events (session_id);

alter table public.quote_funnel_events enable row level security;
revoke all on public.quote_funnel_events from anon, authenticated;

comment on table public.quote_funnel_events is
  'Homepage quote form funnel. Anonymous step views and multiple-choice answers only. Server-only inserts (service role).';

-- Example: how many sessions reached each homeowner step in the last 30 days.
-- select step, count(distinct session_id) as sessions
-- from public.quote_funnel_events
-- where event = 'step_view' and path = 'home' and created_at > now() - interval '30 days'
-- group by step
-- order by sessions desc;
