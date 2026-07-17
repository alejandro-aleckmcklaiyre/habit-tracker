-- Initial schema for Habit Accountability Tracker
-- Tables: profiles, habits, checkins, partnerships, nudges, notifications
-- All tables use Row-Level Security.
--
-- Structure: all tables are created first (in dependency order), then all
-- RLS policies are added afterward, since some policies reference tables
-- that are declared later in dependency order (e.g. habits policies
-- reference partnerships).

-- =========================================
-- Tables
-- =========================================

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  timezone text not null default 'UTC',
  reminder_time time,
  created_at timestamptz not null default now()
);

comment on table public.profiles is 'One row per user, extends auth.users with app-specific profile data.';

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  description text,
  frequency jsonb not null default '{"type": "daily"}'::jsonb,
  color text,
  icon text,
  start_date date not null default current_date,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

comment on table public.habits is 'Habits created and owned by a user.';

create index habits_owner_id_idx on public.habits (owner_id);

create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  date date not null,
  completed_at timestamptz not null default now(),
  note text,
  unique (habit_id, date)
);

comment on table public.checkins is 'Daily check-in records per habit.';

create index checkins_habit_id_idx on public.checkins (habit_id);
create index checkins_user_id_idx on public.checkins (user_id);

create table public.partnerships (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  partner_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  created_at timestamptz not null default now(),
  unique (habit_id, partner_id)
);

comment on table public.partnerships is 'Accountability partner invitations/links between a habit owner and a partner.';

create index partnerships_habit_id_idx on public.partnerships (habit_id);
create index partnerships_partner_id_idx on public.partnerships (partner_id);
create index partnerships_owner_id_idx on public.partnerships (owner_id);

create table public.nudges (
  id uuid primary key default gen_random_uuid(),
  partnership_id uuid not null references public.partnerships (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  message text not null,
  created_at timestamptz not null default now(),
  sent_date date generated always as ((created_at at time zone 'utc')::date) stored
);

comment on table public.nudges is 'Encouragement/reminder messages sent by a partner, max one per day per habit (enforced by unique index below).';

create index nudges_partnership_id_idx on public.nudges (partnership_id);

-- Enforce max one nudge per day (UTC) per partnership.
create unique index nudges_one_per_day_idx
  on public.nudges (partnership_id, sent_date);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

comment on table public.notifications is 'In-app notifications: nudges received, partner invites, milestone achievements.';

create index notifications_user_id_idx on public.notifications (user_id);

-- =========================================
-- Trigger: auto-create profile row on signup
-- =========================================

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================
-- Row Level Security
-- =========================================

alter table public.profiles enable row level security;
alter table public.habits enable row level security;
alter table public.checkins enable row level security;
alter table public.partnerships enable row level security;
alter table public.nudges enable row level security;
alter table public.notifications enable row level security;

-- profiles

create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "profiles_delete_own"
  on public.profiles
  for delete
  to authenticated
  using ((select auth.uid()) = id);

-- habits

create policy "habits_select_owner"
  on public.habits
  for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "habits_select_partner"
  on public.habits
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.partnerships p
      where p.habit_id = habits.id
        and p.partner_id = (select auth.uid())
        and p.status = 'accepted'
    )
  );

create policy "habits_insert_owner"
  on public.habits
  for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "habits_update_owner"
  on public.habits
  for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "habits_delete_owner"
  on public.habits
  for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

-- checkins

create policy "checkins_select_owner"
  on public.checkins
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "checkins_select_partner"
  on public.checkins
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.partnerships p
      where p.habit_id = checkins.habit_id
        and p.partner_id = (select auth.uid())
        and p.status = 'accepted'
    )
  );

create policy "checkins_insert_owner"
  on public.checkins
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.habits h
      where h.id = checkins.habit_id
        and h.owner_id = (select auth.uid())
    )
  );

create policy "checkins_update_owner"
  on public.checkins
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "checkins_delete_owner"
  on public.checkins
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- partnerships

create policy "partnerships_select_involved"
  on public.partnerships
  for select
  to authenticated
  using (
    (select auth.uid()) = owner_id
    or (select auth.uid()) = partner_id
  );

create policy "partnerships_insert_owner"
  on public.partnerships
  for insert
  to authenticated
  with check (
    (select auth.uid()) = owner_id
    and exists (
      select 1 from public.habits h
      where h.id = partnerships.habit_id
        and h.owner_id = (select auth.uid())
    )
  );

create policy "partnerships_update_involved"
  on public.partnerships
  for update
  to authenticated
  using (
    (select auth.uid()) = owner_id
    or (select auth.uid()) = partner_id
  )
  with check (
    (select auth.uid()) = owner_id
    or (select auth.uid()) = partner_id
  );

create policy "partnerships_delete_owner"
  on public.partnerships
  for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

-- nudges

create policy "nudges_select_involved"
  on public.nudges
  for select
  to authenticated
  using (
    exists (
      select 1 from public.partnerships p
      where p.id = nudges.partnership_id
        and (p.owner_id = (select auth.uid()) or p.partner_id = (select auth.uid()))
    )
  );

create policy "nudges_insert_partner"
  on public.nudges
  for insert
  to authenticated
  with check (
    (select auth.uid()) = sender_id
    and exists (
      select 1 from public.partnerships p
      where p.id = nudges.partnership_id
        and p.partner_id = (select auth.uid())
        and p.status = 'accepted'
    )
  );

-- notifications

create policy "notifications_select_own"
  on public.notifications
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "notifications_update_own"
  on public.notifications
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "notifications_delete_own"
  on public.notifications
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
