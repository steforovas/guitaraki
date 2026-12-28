-- first user iteration: profiles sit next to supabase auth.
-- passwords stay hashed in auth.users and never land in this table.
-- keep email confirmation on in the supabase dashboard.
-- add these redirect urls: http://localhost:5173/auth/callback and the production /auth/callback url.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique not null,
  created_at timestamptz not null default now(),
  is_admin boolean not null default false
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, created_at)
  values (new.id, new.email, coalesce(new.created_at, now()));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

drop policy if exists "users can read own profile" on public.profiles;

create policy "users can read own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

-- no insert, update, or delete policies: clients cannot write profiles or set is_admin.
