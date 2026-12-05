-- Apply after supabase/schema.sql and 002_profile_interests.sql.
-- Enables opt-in cloud sync for saved places, trips, and visit marks,
-- plus private in-app account deletion requests and scheduled history purge.
begin;

create table if not exists public.explorer_trips (
 user_id uuid not null references public.explorer_profiles(id) on delete cascade,
 trip_id text not null check (char_length(trip_id) between 1 and 120),
 payload jsonb not null check (octet_length(payload::text) <= 262144),
 updated_at timestamptz not null default now(),
 deleted_at timestamptz,
 primary key (user_id, trip_id)
);

create table if not exists public.explorer_saved_places (
 user_id uuid not null references public.explorer_profiles(id) on delete cascade,
 place_id text not null check (char_length(place_id) between 1 and 220),
 payload jsonb not null check (octet_length(payload::text) <= 16384),
 updated_at timestamptz not null default now(),
 deleted_at timestamptz,
 primary key (user_id, place_id)
);

create table if not exists public.explorer_visits (
 user_id uuid not null references public.explorer_profiles(id) on delete cascade,
 place_id text not null check (char_length(place_id) between 1 and 220),
 payload jsonb not null check (octet_length(payload::text) <= 8192),
 updated_at timestamptz not null default now(),
 deleted_at timestamptz,
 primary key (user_id, place_id)
);

create table if not exists public.explorer_deletion_requests (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null unique,
 requested_at timestamptz not null default now(),
 status text not null default 'pending' check (status in ('pending','completed'))
);

create index if not exists explorer_trips_owner_updated on public.explorer_trips(user_id, updated_at desc);
create index if not exists explorer_saved_owner_updated on public.explorer_saved_places(user_id, updated_at desc);
create index if not exists explorer_visits_owner_updated on public.explorer_visits(user_id, updated_at desc);

alter table public.explorer_trips enable row level security;
alter table public.explorer_saved_places enable row level security;
alter table public.explorer_visits enable row level security;
alter table public.explorer_deletion_requests enable row level security;

revoke all on public.explorer_trips, public.explorer_saved_places, public.explorer_visits, public.explorer_deletion_requests from anon, authenticated;

grant select, insert, update, delete on public.explorer_trips to authenticated;
grant select, insert, update, delete on public.explorer_saved_places to authenticated;
grant select, insert, update, delete on public.explorer_visits to authenticated;
grant select on public.explorer_deletion_requests to authenticated;

drop policy if exists own_trips_all on public.explorer_trips;
create policy own_trips_all on public.explorer_trips for all to authenticated
 using ((select auth.uid()) = user_id)
 with check ((select auth.uid()) = user_id);

drop policy if exists own_saved_all on public.explorer_saved_places;
create policy own_saved_all on public.explorer_saved_places for all to authenticated
 using ((select auth.uid()) = user_id)
 with check ((select auth.uid()) = user_id);

drop policy if exists own_visits_all on public.explorer_visits;
create policy own_visits_all on public.explorer_visits for all to authenticated
 using ((select auth.uid()) = user_id)
 with check ((select auth.uid()) = user_id);

drop policy if exists own_deletion_read on public.explorer_deletion_requests;
create policy own_deletion_read on public.explorer_deletion_requests for select to authenticated
 using ((select auth.uid()) = user_id);

-- Private self-service account deletion: wipes all cloud user tables immediately
-- and logs a private operator ticket to purge the auth.users identity.
create or replace function public.request_account_deletion()
returns void language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid();
begin
 if owner_id is null then raise exception 'Authentication required'; end if;
 delete from public.explorer_searches where user_id = owner_id;
 delete from public.explorer_trips where user_id = owner_id;
 delete from public.explorer_saved_places where user_id = owner_id;
 delete from public.explorer_visits where user_id = owner_id;
 delete from public.explorer_profiles where id = owner_id;
 insert into public.explorer_deletion_requests(user_id, requested_at, status)
 values (owner_id, now(), 'pending')
 on conflict (user_id) do update set requested_at = now(), status = 'pending';
end $$;

revoke all on function public.request_account_deletion() from public, anon;
grant execute on function public.request_account_deletion() to authenticated;

-- Daily retention purge helper (schedule via Supabase pg_cron).
create or replace function public.purge_expired_search_history()
returns integer language plpgsql security definer set search_path = '' as $$
declare removed integer;
begin
 delete from public.explorer_searches where created_at <= now() - interval '90 days';
 get diagnostics removed = row_count;
 return removed;
end $$;

revoke all on function public.purge_expired_search_history() from public, anon, authenticated;

commit;
