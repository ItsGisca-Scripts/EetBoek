create table if not exists public.diary_users (
    id uuid primary key default gen_random_uuid(),
    name text not null check (char_length(name) between 1 and 80),
    code_hash text not null unique,
    active boolean not null default true,
    approved boolean not null default true,
    token_version integer not null default 1,
    created_at timestamptz not null default now()
);

alter table public.diary_users
    add column if not exists approved boolean not null default true;

create table if not exists public.app_settings (
    id integer primary key check (id = 1),
    registration_enabled boolean not null default false
);

insert into public.app_settings (id, registration_enabled)
values (1, false)
on conflict (id) do nothing;

create table if not exists public.diary_entries (
    user_id uuid not null references public.diary_users(id) on delete cascade,
    entry_date date not null,
    data jsonb not null,
    primary key (user_id, entry_date)
);

create table if not exists public.app_changes (
    id uuid primary key default gen_random_uuid(),
    title text not null check (char_length(title) between 1 and 120),
    message text not null check (char_length(message) between 1 and 4000),
    created_at timestamptz not null default now(),
    revision integer not null default 1 check (revision > 0)
);

create table if not exists public.diary_change_reads (
    user_id uuid not null references public.diary_users(id) on delete cascade,
    change_id uuid not null references public.app_changes(id) on delete cascade,
    read_at timestamptz not null default now(),
    seen_revision integer not null default 0,
    primary key (user_id, change_id)
);

create table if not exists public.bug_reports (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references public.diary_users(id) on delete set null,
    reporter_name text not null default '' check (char_length(reporter_name) <= 80),
    title text not null default 'Bugmelding' check (char_length(title) between 1 and 120),
    description text not null check (char_length(description) between 1 and 4000),
    page_url text not null default '',
    user_agent text not null default '',
    status text not null default 'open' check (status in ('open', 'fixed')),
    created_at timestamptz not null default now(),
    fixed_at timestamptz
);

create index if not exists bug_reports_status_created_idx
    on public.bug_reports (status, created_at desc);

alter table public.bug_reports enable row level security;
revoke all on public.bug_reports from anon, authenticated;
grant all on public.bug_reports to service_role;

alter table public.app_changes
    add column if not exists revision integer not null default 1;
alter table public.diary_change_reads
    add column if not exists seen_revision integer not null default 0;
update public.diary_change_reads as reads
set seen_revision = changes.revision
from public.app_changes as changes
where reads.change_id = changes.id
  and reads.seen_revision = 0;

alter table public.diary_users enable row level security;
alter table public.app_settings enable row level security;
alter table public.diary_entries enable row level security;
alter table public.app_changes enable row level security;
alter table public.diary_change_reads enable row level security;

revoke all on public.diary_users from anon, authenticated;
revoke all on public.app_settings from anon, authenticated;
revoke all on public.diary_entries from anon, authenticated;
revoke all on public.app_changes from anon, authenticated;
revoke all on public.diary_change_reads from anon, authenticated;
grant all on public.diary_users to service_role;
grant all on public.app_settings to service_role;
grant all on public.diary_entries to service_role;
grant all on public.app_changes to service_role;
grant all on public.diary_change_reads to service_role;
