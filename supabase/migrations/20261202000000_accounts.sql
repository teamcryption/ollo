-- ollo accounts (Supabase project "ollo", ref sqesyzytkmouwfjemppn). Auth = Supabase Auth.
-- Users may read their own rows and edit only profile fields; plan/billing columns are written
-- by the service role only (future payment webhook).

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  role text check (role in ('designer','developer','marketing','founder','student')),
  uses text[] not null default '{}',
  onboarded boolean not null default false,
  figma_connected date,
  plan text not null default 'free' check (plan in ('free','pro','lifetime')),
  purchased date,
  batches_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null default current_date,
  label text not null,
  amount numeric(10,2) not null
);
create index if not exists invoices_user on public.invoices (user_id, date desc);

create table if not exists public.favourites (
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) <= 100),
  created_at timestamptz not null default now(),
  primary key (user_id, name)
);

alter table public.profiles enable row level security;
alter table public.invoices enable row level security;
alter table public.favourites enable row level security;

drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "own invoices read" on public.invoices;
create policy "own invoices read" on public.invoices for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "own favourites" on public.favourites;
create policy "own favourites" on public.favourites for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Column-level protection: clients can only change profile fields, never plan/billing.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, role, uses, onboarded, figma_connected) on public.profiles to authenticated;
revoke all on public.invoices from anon, authenticated;
grant select on public.invoices to authenticated;
revoke all on public.favourites from anon, authenticated;
grant select, insert, delete on public.favourites to authenticated;

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- New auth user -> profile row (name from sign-up metadata or the email's local part).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
