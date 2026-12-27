-- Island Cleaner setup for a Supabase project.
-- Run the whole file once in the Supabase SQL Editor. Running it again is safe.
-- It only creates things for Island Cleaner. Existing tables are not changed.
--
--   island_cleaner       real data (published app)
--   island_cleaner_dev   test data (preview)
--
-- The app reaches each schema through one function that only the service role key may call.
-- The function runs as a role that has access to Island Cleaner's own schema and nothing else.

begin;

-- ==================== island_cleaner ====================
create schema if not exists island_cleaner;
set local search_path = island_cleaner;

create table if not exists "sessions" (
	"sid" varchar PRIMARY KEY NOT NULL,
	"sess" jsonb NOT NULL,
	"expire" timestamp NOT NULL
);

create table if not exists "users" (
	"id" text PRIMARY KEY NOT NULL,
	"username" text,
	"display_name" text,
	"email" text,
	"profile_image_url" text,
	"xp" integer DEFAULT 0 NOT NULL,
	"level" integer DEFAULT 1 NOT NULL,
	"total_cleanups" integer DEFAULT 0 NOT NULL,
	"total_reports" integer DEFAULT 0 NOT NULL,
	"streak_days" integer DEFAULT 0 NOT NULL,
	"last_activity_at" timestamp with time zone,
	"team_id" integer,
	"home_lat" double precision,
	"home_lng" double precision,
	"country_code" text,
	"city" text,
	"city_lat" double precision,
	"city_lng" double precision,
	"onboarded_at" timestamp with time zone,
	"points_spent" integer DEFAULT 0 NOT NULL,
	"referred_by_partner_id" integer,
	"membership_partner_id" integer,
	"membership_status" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);

create table if not exists "achievements" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "achievements_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"key" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"icon_emoji" text DEFAULT '🏆' NOT NULL,
	"xp_reward" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "achievements_key_unique" UNIQUE("key")
);

create table if not exists "user_achievements" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "user_achievements_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"achievement_id" integer NOT NULL,
	"earned_at" timestamp with time zone DEFAULT now() NOT NULL
);

create table if not exists "cleanup_reports" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "cleanup_reports_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"spot_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"image_after_url" text NOT NULL,
	"verification_count" integer DEFAULT 0 NOT NULL,
	"verified" text DEFAULT 'false' NOT NULL,
	"is_first_cleaner" boolean DEFAULT false NOT NULL,
	"xp_awarded" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

create table if not exists "cleanup_votes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "cleanup_votes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"cleanup_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"vote" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

create table if not exists "trash_spot_votes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "trash_spot_votes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"spot_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"vote" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

create table if not exists "trash_spots" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "trash_spots_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"latitude" real NOT NULL,
	"longitude" real NOT NULL,
	"severity" text DEFAULT 'medium' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"image_before_url" text NOT NULL,
	"title" text,
	"description" text,
	"confirm_count" integer DEFAULT 0 NOT NULL,
	"xp_reward" integer DEFAULT 150 NOT NULL,
	"reported_by" text NOT NULL,
	"report_xp" integer DEFAULT 25 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

create table if not exists "teams" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "teams_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"description" text,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "teams_name_unique" UNIQUE("name")
);

create table if not exists "partners" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "partners_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"type" text NOT NULL,
	"description" text,
	"country_code" text NOT NULL,
	"city" text NOT NULL,
	"address" text,
	"latitude" double precision,
	"longitude" double precision,
	"website" text NOT NULL,
	"contact_email" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"owner_user_id" text NOT NULL,
	"referral_code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reviewed_at" timestamp with time zone,
	CONSTRAINT "partners_referral_code_unique" UNIQUE("referral_code")
);

create table if not exists "redemptions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "redemptions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"reward_id" integer NOT NULL,
	"partner_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"code" text NOT NULL,
	"points_cost" integer NOT NULL,
	"status" text DEFAULT 'issued' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"used_at" timestamp with time zone
);

create table if not exists "rewards" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "rewards_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"partner_id" integer NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"points_cost" integer NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

create index if not exists "IDX_session_expire" ON "sessions" USING btree ("expire");
create unique index if not exists "cleanup_votes_user_cleanup_idx" ON "cleanup_votes" USING btree ("user_id","cleanup_id");
create unique index if not exists "trash_spot_votes_user_spot_idx" ON "trash_spot_votes" USING btree ("user_id","spot_id");
create unique index if not exists "redemptions_partner_code_idx" ON "redemptions" USING btree ("partner_id","code");
create index if not exists "redemptions_user_idx" ON "redemptions" USING btree ("user_id");

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'island_cleaner_app') then
    create role island_cleaner_app nologin;
  end if;
end $$;
grant island_cleaner_app to current_user;

grant usage on schema island_cleaner to island_cleaner_app;
grant select, insert, update, delete on all tables in schema island_cleaner to island_cleaner_app;
grant usage, select on all sequences in schema island_cleaner to island_cleaner_app;
alter table sessions enable row level security;
drop policy if exists app_access on sessions;
create policy app_access on sessions for all to island_cleaner_app using (true) with check (true);
alter table users enable row level security;
drop policy if exists app_access on users;
create policy app_access on users for all to island_cleaner_app using (true) with check (true);
alter table achievements enable row level security;
drop policy if exists app_access on achievements;
create policy app_access on achievements for all to island_cleaner_app using (true) with check (true);
alter table user_achievements enable row level security;
drop policy if exists app_access on user_achievements;
create policy app_access on user_achievements for all to island_cleaner_app using (true) with check (true);
alter table cleanup_reports enable row level security;
drop policy if exists app_access on cleanup_reports;
create policy app_access on cleanup_reports for all to island_cleaner_app using (true) with check (true);
alter table cleanup_votes enable row level security;
drop policy if exists app_access on cleanup_votes;
create policy app_access on cleanup_votes for all to island_cleaner_app using (true) with check (true);
alter table trash_spot_votes enable row level security;
drop policy if exists app_access on trash_spot_votes;
create policy app_access on trash_spot_votes for all to island_cleaner_app using (true) with check (true);
alter table trash_spots enable row level security;
drop policy if exists app_access on trash_spots;
create policy app_access on trash_spots for all to island_cleaner_app using (true) with check (true);
alter table teams enable row level security;
drop policy if exists app_access on teams;
create policy app_access on teams for all to island_cleaner_app using (true) with check (true);
alter table partners enable row level security;
drop policy if exists app_access on partners;
create policy app_access on partners for all to island_cleaner_app using (true) with check (true);
alter table redemptions enable row level security;
drop policy if exists app_access on redemptions;
create policy app_access on redemptions for all to island_cleaner_app using (true) with check (true);
alter table rewards enable row level security;
drop policy if exists app_access on rewards;
create policy app_access on rewards for all to island_cleaner_app using (true) with check (true);

create or replace function public.island_cleaner_sql(q text, mode text) returns json
language plpgsql security definer
set search_path = island_cleaner, pg_temp
set standard_conforming_strings = on
set timezone = 'UTC'
as $fn$
declare
  r record;
  acc json[] := '{}';
begin
  if mode = 'run' then
    execute q;
    return '[]'::json;
  end if;
  for r in execute q loop
    if mode = 'array' then
      -- values in column order, so joined columns with the same name are all kept
      acc := acc || (select json_agg(e.value order by e.ord)
                     from json_each(row_to_json(r)) with ordinality as e(key, value, ord));
    else
      acc := acc || row_to_json(r);
    end if;
  end loop;
  return array_to_json(acc);
end
$fn$;

revoke all on function public.island_cleaner_sql(text, text) from public, anon, authenticated;
grant execute on function public.island_cleaner_sql(text, text) to service_role;
grant create on schema public to island_cleaner_app;
alter function public.island_cleaner_sql(text, text) owner to island_cleaner_app;
revoke create on schema public from island_cleaner_app;

-- ==================== island_cleaner_dev ====================
create schema if not exists island_cleaner_dev;
set local search_path = island_cleaner_dev;

create table if not exists "sessions" (
	"sid" varchar PRIMARY KEY NOT NULL,
	"sess" jsonb NOT NULL,
	"expire" timestamp NOT NULL
);

create table if not exists "users" (
	"id" text PRIMARY KEY NOT NULL,
	"username" text,
	"display_name" text,
	"email" text,
	"profile_image_url" text,
	"xp" integer DEFAULT 0 NOT NULL,
	"level" integer DEFAULT 1 NOT NULL,
	"total_cleanups" integer DEFAULT 0 NOT NULL,
	"total_reports" integer DEFAULT 0 NOT NULL,
	"streak_days" integer DEFAULT 0 NOT NULL,
	"last_activity_at" timestamp with time zone,
	"team_id" integer,
	"home_lat" double precision,
	"home_lng" double precision,
	"country_code" text,
	"city" text,
	"city_lat" double precision,
	"city_lng" double precision,
	"onboarded_at" timestamp with time zone,
	"points_spent" integer DEFAULT 0 NOT NULL,
	"referred_by_partner_id" integer,
	"membership_partner_id" integer,
	"membership_status" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);

create table if not exists "achievements" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "achievements_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"key" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"icon_emoji" text DEFAULT '🏆' NOT NULL,
	"xp_reward" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "achievements_key_unique" UNIQUE("key")
);

create table if not exists "user_achievements" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "user_achievements_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"achievement_id" integer NOT NULL,
	"earned_at" timestamp with time zone DEFAULT now() NOT NULL
);

create table if not exists "cleanup_reports" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "cleanup_reports_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"spot_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"image_after_url" text NOT NULL,
	"verification_count" integer DEFAULT 0 NOT NULL,
	"verified" text DEFAULT 'false' NOT NULL,
	"is_first_cleaner" boolean DEFAULT false NOT NULL,
	"xp_awarded" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

create table if not exists "cleanup_votes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "cleanup_votes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"cleanup_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"vote" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

create table if not exists "trash_spot_votes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "trash_spot_votes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"spot_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"vote" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

create table if not exists "trash_spots" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "trash_spots_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"latitude" real NOT NULL,
	"longitude" real NOT NULL,
	"severity" text DEFAULT 'medium' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"image_before_url" text NOT NULL,
	"title" text,
	"description" text,
	"confirm_count" integer DEFAULT 0 NOT NULL,
	"xp_reward" integer DEFAULT 150 NOT NULL,
	"reported_by" text NOT NULL,
	"report_xp" integer DEFAULT 25 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

create table if not exists "teams" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "teams_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"description" text,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "teams_name_unique" UNIQUE("name")
);

create table if not exists "partners" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "partners_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"type" text NOT NULL,
	"description" text,
	"country_code" text NOT NULL,
	"city" text NOT NULL,
	"address" text,
	"latitude" double precision,
	"longitude" double precision,
	"website" text NOT NULL,
	"contact_email" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"owner_user_id" text NOT NULL,
	"referral_code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reviewed_at" timestamp with time zone,
	CONSTRAINT "partners_referral_code_unique" UNIQUE("referral_code")
);

create table if not exists "redemptions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "redemptions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"reward_id" integer NOT NULL,
	"partner_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"code" text NOT NULL,
	"points_cost" integer NOT NULL,
	"status" text DEFAULT 'issued' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"used_at" timestamp with time zone
);

create table if not exists "rewards" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "rewards_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"partner_id" integer NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"points_cost" integer NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

create index if not exists "IDX_session_expire" ON "sessions" USING btree ("expire");
create unique index if not exists "cleanup_votes_user_cleanup_idx" ON "cleanup_votes" USING btree ("user_id","cleanup_id");
create unique index if not exists "trash_spot_votes_user_spot_idx" ON "trash_spot_votes" USING btree ("user_id","spot_id");
create unique index if not exists "redemptions_partner_code_idx" ON "redemptions" USING btree ("partner_id","code");
create index if not exists "redemptions_user_idx" ON "redemptions" USING btree ("user_id");

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'island_cleaner_dev_app') then
    create role island_cleaner_dev_app nologin;
  end if;
end $$;
grant island_cleaner_dev_app to current_user;

grant usage on schema island_cleaner_dev to island_cleaner_dev_app;
grant select, insert, update, delete on all tables in schema island_cleaner_dev to island_cleaner_dev_app;
grant usage, select on all sequences in schema island_cleaner_dev to island_cleaner_dev_app;
alter table sessions enable row level security;
drop policy if exists app_access on sessions;
create policy app_access on sessions for all to island_cleaner_dev_app using (true) with check (true);
alter table users enable row level security;
drop policy if exists app_access on users;
create policy app_access on users for all to island_cleaner_dev_app using (true) with check (true);
alter table achievements enable row level security;
drop policy if exists app_access on achievements;
create policy app_access on achievements for all to island_cleaner_dev_app using (true) with check (true);
alter table user_achievements enable row level security;
drop policy if exists app_access on user_achievements;
create policy app_access on user_achievements for all to island_cleaner_dev_app using (true) with check (true);
alter table cleanup_reports enable row level security;
drop policy if exists app_access on cleanup_reports;
create policy app_access on cleanup_reports for all to island_cleaner_dev_app using (true) with check (true);
alter table cleanup_votes enable row level security;
drop policy if exists app_access on cleanup_votes;
create policy app_access on cleanup_votes for all to island_cleaner_dev_app using (true) with check (true);
alter table trash_spot_votes enable row level security;
drop policy if exists app_access on trash_spot_votes;
create policy app_access on trash_spot_votes for all to island_cleaner_dev_app using (true) with check (true);
alter table trash_spots enable row level security;
drop policy if exists app_access on trash_spots;
create policy app_access on trash_spots for all to island_cleaner_dev_app using (true) with check (true);
alter table teams enable row level security;
drop policy if exists app_access on teams;
create policy app_access on teams for all to island_cleaner_dev_app using (true) with check (true);
alter table partners enable row level security;
drop policy if exists app_access on partners;
create policy app_access on partners for all to island_cleaner_dev_app using (true) with check (true);
alter table redemptions enable row level security;
drop policy if exists app_access on redemptions;
create policy app_access on redemptions for all to island_cleaner_dev_app using (true) with check (true);
alter table rewards enable row level security;
drop policy if exists app_access on rewards;
create policy app_access on rewards for all to island_cleaner_dev_app using (true) with check (true);

create or replace function public.island_cleaner_dev_sql(q text, mode text) returns json
language plpgsql security definer
set search_path = island_cleaner_dev, pg_temp
set standard_conforming_strings = on
set timezone = 'UTC'
as $fn$
declare
  r record;
  acc json[] := '{}';
begin
  if mode = 'run' then
    execute q;
    return '[]'::json;
  end if;
  for r in execute q loop
    if mode = 'array' then
      -- values in column order, so joined columns with the same name are all kept
      acc := acc || (select json_agg(e.value order by e.ord)
                     from json_each(row_to_json(r)) with ordinality as e(key, value, ord));
    else
      acc := acc || row_to_json(r);
    end if;
  end loop;
  return array_to_json(acc);
end
$fn$;

revoke all on function public.island_cleaner_dev_sql(text, text) from public, anon, authenticated;
grant execute on function public.island_cleaner_dev_sql(text, text) to service_role;
grant create on schema public to island_cleaner_dev_app;
alter function public.island_cleaner_dev_sql(text, text) owner to island_cleaner_dev_app;
revoke create on schema public from island_cleaner_dev_app;

commit;

-- Make the new functions visible to the API straight away.
notify pgrst, 'reload schema';
