-- Supabase schema for Timestripe cloud sync (Goals/Workspaces + Change log)
-- Idempotent-ish: run in Supabase SQL editor. Assumes extensions available.

-- Enable required extension for UUID if not present
create extension if not exists "uuid-ossp";

-- =====================
-- Tables
-- =====================

-- Workspaces (UUID id)
create table if not exists public.workspaces (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null,
  name text not null,
  description text,
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  description text,
  completed boolean not null default false,
  background_color text,
  planned_year int not null,
  planned_month int,
  planned_week int,
  planned_day date,
  parent_id uuid,
  level int not null default 0,
  horizon text not null check (horizon in ('hours','days','weeks','months','years')),
  is_pinned boolean default false,
  custom_order numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- parent_id FK (self ref) optional for performance reasons
do $$ begin
  if not exists (
    select 1 from pg_constraint where conname = 'goals_parent_fk'
  ) then
    alter table public.goals
      add constraint goals_parent_fk foreign key (parent_id)
      references public.goals(id) on delete set null;
  end if;
end $$;

-- Change log for sync (server ordered)
create table if not exists public.sync_changes (
  id bigserial primary key,
  server_version bigserial unique,
  user_id uuid not null,
  entity text not null check (entity in ('goal','workspace')),
  entity_id uuid not null,
  op text not null check (op in ('upsert','delete')),
  data jsonb,
  updated_at timestamptz not null default now()
);

-- Migrations (safe-ish): normalize IDs to integers (0 for default)
-- DO $$
-- BEGIN
  -- If workspaces.id is text, convert to integer ids
  IF EXISTS(
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='workspaces' AND column_name='id' AND data_type='text'
  ) THEN
    -- Map 'default' -> '0'
    UPDATE public.workspaces SET id = '0' WHERE id = 'default';

    -- Assign numeric ids to remaining non-numeric rows using row_number + current max
    WITH numeric_max AS (
      SELECT COALESCE(MAX(CASE WHEN id ~ '^[0-9]+$' THEN id::bigint END), -1) AS max_num FROM public.workspaces
    ), to_conv AS (
      SELECT id AS old_id,
             (SELECT max_num FROM numeric_max) + ROW_NUMBER() OVER (ORDER BY id) AS new_id
      FROM public.workspaces
      WHERE id !~ '^[0-9]+$'
    )
    UPDATE public.workspaces w
    SET id = to_conv.new_id::text
    FROM to_conv
    WHERE w.id = to_conv.old_id;

    -- Drop FK, cast types to bigint, re-add FK
    IF EXISTS (
      SELECT 1 FROM information_schema.table_constraints
      WHERE constraint_schema='public' AND table_name='goals' AND constraint_type='FOREIGN KEY' AND constraint_name='goals_workspace_id_fkey'
    ) THEN
      ALTER TABLE public.goals DROP CONSTRAINT goals_workspace_id_fkey;
    END IF;
    ALTER TABLE public.workspaces ALTER COLUMN id TYPE bigint USING id::bigint;
    ALTER TABLE public.goals ALTER COLUMN workspace_id TYPE bigint USING workspace_id::bigint;
    ALTER TABLE public.goals ADD CONSTRAINT goals_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES public.workspaces(id) ON DELETE CASCADE;
  END IF;

  -- If activity_logs.workspace_id is text, convert to bigint
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='activity_logs' AND column_name='workspace_id' AND data_type='text'
  ) THEN
    ALTER TABLE public.activity_logs ALTER COLUMN workspace_id TYPE bigint USING workspace_id::bigint;
  END IF;
-- END
-- $$;

-- =====================
-- Indexes
-- =====================
create index if not exists idx_goals_user_updated on public.goals(user_id, updated_at desc);
create index if not exists idx_goals_workspace on public.goals(workspace_id);
create index if not exists idx_sync_changes_user_version on public.sync_changes(user_id, server_version);

-- Activity logs (append-only, aggregated server-side, synced by timestamp)
create table if not exists public.activity_logs (
  user_id uuid not null,
  id text not null,
  type text not null check (type in ('goal_created','goal_completed','goal_deleted','goal_updated')),
  entity_type text not null check (entity_type in ('goal','subgoal')),
  entity_id text not null,
  title text not null,
  description text,
  timestamp timestamptz not null,
  workspace_id text not null,
  metadata jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists idx_activity_logs_user_ts on public.activity_logs(user_id, timestamp);

-- =====================
-- Triggers: audit/changes
-- =====================

create or replace function public.fn_touch_updated_at()
returns trigger as $$
begin
  new.updated_at := now();
  return new;
end; $$ language plpgsql;

create or replace function public.fn_emit_change_on_upsert()
returns trigger as $$
begin
  insert into public.sync_changes(user_id, entity, entity_id, op, data, updated_at)
  values (new.user_id, tg_argv[0]::text, new.id, 'upsert', to_jsonb(new), now());
  return new;
end; $$ language plpgsql;

create or replace function public.fn_emit_change_on_delete()
returns trigger as $$
begin
  insert into public.sync_changes(user_id, entity, entity_id, op, data, updated_at)
  values (old.user_id, tg_argv[0]::text, old.id, 'delete', null, now());
  return old;
end; $$ language plpgsql;

-- workspaces triggers
drop trigger if exists trg_workspaces_touch on public.workspaces;
create trigger trg_workspaces_touch before update on public.workspaces
for each row execute procedure public.fn_touch_updated_at();

drop trigger if exists trg_workspaces_upsert on public.workspaces;
create trigger trg_workspaces_upsert after insert or update on public.workspaces
for each row execute procedure public.fn_emit_change_on_upsert('workspace');

drop trigger if exists trg_workspaces_delete on public.workspaces;
create trigger trg_workspaces_delete after delete on public.workspaces
for each row execute procedure public.fn_emit_change_on_delete('workspace');

-- goals triggers
drop trigger if exists trg_goals_touch on public.goals;
create trigger trg_goals_touch before update on public.goals
for each row execute procedure public.fn_touch_updated_at();

drop trigger if exists trg_goals_upsert on public.goals;
create trigger trg_goals_upsert after insert or update on public.goals
for each row execute procedure public.fn_emit_change_on_upsert('goal');

drop trigger if exists trg_goals_delete on public.goals;
create trigger trg_goals_delete after delete on public.goals
for each row execute procedure public.fn_emit_change_on_delete('goal');

-- =====================
-- RLS Policies
-- =====================
alter table public.workspaces enable row level security;
alter table public.goals enable row level security;
alter table public.sync_changes enable row level security;
alter table public.activity_logs enable row level security;

-- Workspaces policies
drop policy if exists ws_select on public.workspaces;
create policy ws_select on public.workspaces for select using (user_id = auth.uid());

drop policy if exists ws_insert on public.workspaces;
create policy ws_insert on public.workspaces for insert with check (user_id = auth.uid());

drop policy if exists ws_update on public.workspaces;
create policy ws_update on public.workspaces for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists ws_delete on public.workspaces;
create policy ws_delete on public.workspaces for delete using (user_id = auth.uid());

-- Goals policies
drop policy if exists goals_select on public.goals;
create policy goals_select on public.goals for select using (user_id = auth.uid());

drop policy if exists goals_insert on public.goals;
create policy goals_insert on public.goals for insert with check (user_id = auth.uid());

drop policy if exists goals_update on public.goals;
create policy goals_update on public.goals for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists goals_delete on public.goals;
create policy goals_delete on public.goals for delete using (user_id = auth.uid());

-- Sync changes policies (read-only to clients)
drop policy if exists changes_select on public.sync_changes;
create policy changes_select on public.sync_changes for select using (user_id = auth.uid());

-- optionally prevent direct writes by clients (triggers will write)
drop policy if exists changes_insert on public.sync_changes;
create policy changes_insert on public.sync_changes for insert with check (user_id = auth.uid());

-- Activity logs RLS
drop policy if exists al_select on public.activity_logs;
create policy al_select on public.activity_logs for select using (user_id = auth.uid());

drop policy if exists al_insert on public.activity_logs;
create policy al_insert on public.activity_logs for insert with check (user_id = auth.uid());

drop policy if exists al_update on public.activity_logs;
create policy al_update on public.activity_logs for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists al_delete on public.activity_logs;
create policy al_delete on public.activity_logs for delete using (user_id = auth.uid());

-- =====================
-- Defaults helpers (optional): set user_id from auth
-- You can also enforce user_id default via trigger; keeping explicit client set is clearer for Phase 1.

-- Done
