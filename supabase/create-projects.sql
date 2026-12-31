-- saved create sessions: compressed takes live in Cloudflare R2, trim and mix settings live in tables.
-- run this after supabase/schema.sql. the unused create-tracks supabase bucket is leftover from earlier setups.

create table if not exists public.create_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.create_tracks (
  id uuid primary key,
  project_id uuid not null references public.create_projects (id) on delete cascade,
  position integer not null,
  name text,
  start_sec double precision not null,
  end_sec double precision not null,
  volume real not null default 1,
  muted boolean not null default false,
  storage_path text not null,
  repeat_count integer not null default 1,
  looped boolean not null default false,
  slots boolean[] not null default '{true}'
);

alter table public.create_tracks add column if not exists name text;
alter table public.create_projects add column if not exists notes text not null default '';
alter table public.create_tracks add column if not exists repeat_count integer not null default 1;
alter table public.create_tracks add column if not exists looped boolean not null default false;
alter table public.create_tracks add column if not exists slots boolean[] not null default '{true}';

update public.create_tracks
set slots = array_fill(true, array[greatest(repeat_count, 1)])
where coalesce(array_length(slots, 1), 0) = 1
  and repeat_count > 1
  and slots = '{true}';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'create_tracks_repeat_count_check'
    and conrelid = 'public.create_tracks'::regclass
  ) then
    alter table public.create_tracks
    add constraint create_tracks_repeat_count_check check (repeat_count >= 1);
  end if;
end $$;

create index if not exists create_projects_user_id_idx on public.create_projects (user_id);
create index if not exists create_tracks_project_id_idx on public.create_tracks (project_id);

alter table public.create_projects enable row level security;
alter table public.create_tracks enable row level security;

revoke all on public.create_projects from anon, authenticated;
revoke all on public.create_tracks from anon, authenticated;
grant select, insert, update, delete on public.create_projects to authenticated;
grant select, insert, update, delete on public.create_tracks to authenticated;

drop policy if exists "users manage own create projects" on public.create_projects;
create policy "users manage own create projects"
  on public.create_projects
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "users manage own create tracks" on public.create_tracks;
create policy "users manage own create tracks"
  on public.create_tracks
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.create_projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.create_projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );

insert into storage.buckets (id, name, public)
values ('create-tracks', 'create-tracks', false)
on conflict (id) do nothing;

drop policy if exists "users manage own create track files" on storage.objects;
create policy "users manage own create track files"
  on storage.objects
  for all
  to authenticated
  using (
    bucket_id = 'create-tracks'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'create-tracks'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- free accounts can keep 10 saved create projects.
create or replace function public.enforce_create_project_limit()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  project_count integer;
begin
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));

  select count(*) into project_count
  from public.create_projects
  where user_id = new.user_id;

  if project_count >= 10 then
    raise exception 'project_limit'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_create_project_limit() from public, anon, authenticated;

drop trigger if exists create_projects_limit on public.create_projects;

create trigger create_projects_limit
  before insert on public.create_projects
  for each row execute function public.enforce_create_project_limit();
