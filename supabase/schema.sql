-- Schema SQL para Supabase (PostgreSQL + Auth + RLS + Realtime)
-- Execute este script no SQL Editor do seu projeto Supabase ou via migração.

create extension if not exists pgcrypto;

-- Schema privado (não exposto na Data API) para funções auxiliares de RLS
create schema if not exists private;

-- 1. Tabelas principais
create table if not exists public.members (
  id text primary key default gen_random_uuid()::text,
  user_id uuid unique references auth.users(id) on delete set null,
  title text not null default '',
  name text not null,
  email text unique,
  sector text not null check (sector in ('1-D', '2-A', '2-C', 'Coordenação')),
  category text not null check (category in ('Especialista', 'Interno Formação Específica', 'Interno Formação Geral', 'Outro')),
  specialty text not null default 'Medicina Interna',
  role text not null default 'membro' check (role in ('coordenador', 'gestor_sector', 'membro', 'consulta')),
  vacation_quota numeric(4,1) not null default 22,
  stay_start_date date,
  stay_end_date date check (stay_end_date is null or stay_start_date is null or stay_end_date >= stay_start_date),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Migração idempotente para bases de dados já criadas anteriormente
alter table public.members add column if not exists title text not null default '';
alter table public.members alter column title set default '';
alter table public.members add column if not exists specialty text not null default 'Medicina Interna';
alter table public.members add column if not exists stay_start_date date;
alter table public.members add column if not exists stay_end_date date;

create table if not exists public.absences (
  id text primary key default gen_random_uuid()::text,
  member_id text not null references public.members(id) on delete cascade,
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  period text not null default 'full' check (period in ('full', 'morning', 'afternoon')),
  reason text not null check (reason in ('Férias', 'Folgas', 'Baixa/Atestado', 'Descanso compensatório', 'Estágio', 'Licença', 'Outro')),
  status text not null default 'pendente' check (status in ('aprovada', 'pendente', 'rejeitada')),
  notes text default '',
  decision_note text default '',
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.coverage_rules (
  id text primary key default gen_random_uuid()::text,
  sector text not null check (sector in ('1-D', '2-A', '2-C', 'Coordenação')),
  category text not null check (category in ('Especialista', 'Interno Formação Específica', 'Interno Formação Geral', 'Outro', 'TOTAL')),
  min_present integer not null default 0 check (min_present >= 0),
  unique (sector, category)
);

create table if not exists public.app_settings (
  id integer primary key default 1 check (id = 1),
  custom_holidays jsonb not null default '[]'::jsonb,
  alert_only_working_days boolean not null default true
);

insert into public.app_settings (id) values (1) on conflict (id) do nothing;

create index if not exists idx_absences_dates on public.absences (start_date, end_date);
create index if not exists idx_absences_member on public.absences (member_id);
create index if not exists idx_members_sector on public.members (sector);
create index if not exists idx_members_email_lower on public.members (lower(email));

-- 2. Funções auxiliares SECURITY DEFINER em schema privado (não expostas em /rest/v1/rpc)
create or replace function private.get_my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.members where user_id = (select auth.uid()) and active = true limit 1;
$$;

create or replace function private.get_my_sector()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select sector from public.members where user_id = (select auth.uid()) and active = true limit 1;
$$;

create or replace function private.get_my_member_id()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.members where user_id = (select auth.uid()) and active = true limit 1;
$$;

revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
revoke execute on function private.get_my_role() from public, anon;
revoke execute on function private.get_my_sector() from public, anon;
revoke execute on function private.get_my_member_id() from public, anon;
grant execute on function private.get_my_role() to authenticated;
grant execute on function private.get_my_sector() to authenticated;
grant execute on function private.get_my_member_id() to authenticated;

-- Associa automaticamente o utilizador autenticado ao registo de membro pelo email.
-- Se ainda não existir nenhum coordenador vinculado na base de dados, cria/promove o primeiro utilizador autenticado a coordenador.
create or replace function public.claim_member_profile()
returns public.members
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := lower(coalesce(auth.email(), ''));
  v_member public.members;
  v_has_coord boolean;
begin
  if v_uid is null then
    raise exception 'Utilizador não autenticado';
  end if;

  select * into v_member from public.members where user_id = v_uid limit 1;
  if found then
    return v_member;
  end if;

  if v_email <> '' then
    update public.members
       set user_id = v_uid
     where lower(email) = v_email
       and user_id is null
     returning * into v_member;
    if found then
      return v_member;
    end if;
  end if;

  select exists(select 1 from public.members where role = 'coordenador' and user_id is not null)
    into v_has_coord;

  if not v_has_coord then
    insert into public.members (name, email, sector, category, role, user_id)
    values (coalesce(nullif(split_part(v_email, '@', 1), ''), 'Coordenador'), nullif(v_email, ''), 'Coordenação', 'Especialista', 'coordenador', v_uid)
    returning * into v_member;
    return v_member;
  end if;

  return null;
end;
$$;

revoke execute on function public.claim_member_profile() from public, anon;
grant execute on function public.claim_member_profile() to authenticated;

-- 3. Permissões da Data API e Row Level Security (RLS)
revoke all on public.members, public.absences, public.coverage_rules, public.app_settings from anon;
grant select, insert, update, delete on public.members, public.absences, public.coverage_rules, public.app_settings to authenticated;

alter table public.members enable row level security;
alter table public.absences enable row level security;
alter table public.coverage_rules enable row level security;
alter table public.app_settings enable row level security;

-- Políticas MEMBERS
drop policy if exists members_select on public.members;
drop policy if exists members_all_coord on public.members;
drop policy if exists members_insert_coord on public.members;
drop policy if exists members_update_coord on public.members;
drop policy if exists members_delete_coord on public.members;

create policy members_select on public.members
  for select to authenticated
  using ((select private.get_my_role()) is not null);

create policy members_insert_coord on public.members
  for insert to authenticated
  with check ((select private.get_my_role()) = 'coordenador');

create policy members_update_coord on public.members
  for update to authenticated
  using ((select private.get_my_role()) = 'coordenador')
  with check ((select private.get_my_role()) = 'coordenador');

create policy members_delete_coord on public.members
  for delete to authenticated
  using ((select private.get_my_role()) = 'coordenador');

-- Políticas ABSENCES
drop policy if exists absences_select on public.absences;
drop policy if exists absences_insert on public.absences;
drop policy if exists absences_update on public.absences;
drop policy if exists absences_delete on public.absences;

create policy absences_select on public.absences
  for select to authenticated
  using ((select private.get_my_role()) is not null);

create policy absences_insert on public.absences
  for insert to authenticated
  with check (
    (select private.get_my_role()) = 'coordenador'
    or (
      (select private.get_my_role()) = 'gestor_sector'
      and exists (
        select 1 from public.members m
        where m.id = member_id and m.sector = (select private.get_my_sector())
      )
    )
    or (
      (select private.get_my_role()) = 'membro'
      and member_id = (select private.get_my_member_id())
      and status = 'pendente'
    )
  );

create policy absences_update on public.absences
  for update to authenticated
  using (
    (select private.get_my_role()) = 'coordenador'
    or (
      (select private.get_my_role()) = 'gestor_sector'
      and exists (
        select 1 from public.members m
        where m.id = member_id and m.sector = (select private.get_my_sector())
      )
    )
    or (
      (select private.get_my_role()) = 'membro'
      and member_id = (select private.get_my_member_id())
      and status = 'pendente'
    )
  )
  with check (
    (select private.get_my_role()) = 'coordenador'
    or (
      (select private.get_my_role()) = 'gestor_sector'
      and exists (
        select 1 from public.members m
        where m.id = member_id and m.sector = (select private.get_my_sector())
      )
    )
    or (
      (select private.get_my_role()) = 'membro'
      and member_id = (select private.get_my_member_id())
      and status = 'pendente'
    )
  );

create policy absences_delete on public.absences
  for delete to authenticated
  using (
    (select private.get_my_role()) = 'coordenador'
    or (
      (select private.get_my_role()) = 'gestor_sector'
      and exists (
        select 1 from public.members m
        where m.id = member_id and m.sector = (select private.get_my_sector())
      )
    )
    or (
      (select private.get_my_role()) = 'membro'
      and member_id = (select private.get_my_member_id())
      and status = 'pendente'
    )
  );

-- Políticas COVERAGE_RULES
drop policy if exists rules_select on public.coverage_rules;
drop policy if exists rules_coord on public.coverage_rules;
drop policy if exists rules_insert_coord on public.coverage_rules;
drop policy if exists rules_update_coord on public.coverage_rules;
drop policy if exists rules_delete_coord on public.coverage_rules;

create policy rules_select on public.coverage_rules
  for select to authenticated
  using ((select private.get_my_role()) is not null);

create policy rules_insert_coord on public.coverage_rules
  for insert to authenticated
  with check ((select private.get_my_role()) = 'coordenador');

create policy rules_update_coord on public.coverage_rules
  for update to authenticated
  using ((select private.get_my_role()) = 'coordenador')
  with check ((select private.get_my_role()) = 'coordenador');

create policy rules_delete_coord on public.coverage_rules
  for delete to authenticated
  using ((select private.get_my_role()) = 'coordenador');

-- Políticas APP_SETTINGS
drop policy if exists settings_select on public.app_settings;
drop policy if exists settings_coord on public.app_settings;
drop policy if exists settings_insert_coord on public.app_settings;
drop policy if exists settings_update_coord on public.app_settings;
drop policy if exists settings_delete_coord on public.app_settings;

create policy settings_select on public.app_settings
  for select to authenticated
  using ((select private.get_my_role()) is not null);

create policy settings_insert_coord on public.app_settings
  for insert to authenticated
  with check ((select private.get_my_role()) = 'coordenador');

create policy settings_update_coord on public.app_settings
  for update to authenticated
  using ((select private.get_my_role()) = 'coordenador')
  with check ((select private.get_my_role()) = 'coordenador');

create policy settings_delete_coord on public.app_settings
  for delete to authenticated
  using ((select private.get_my_role()) = 'coordenador');

-- 4. Realtime (idempotente)
do $$
declare
  t text;
begin
  foreach t in array array['members', 'absences', 'coverage_rules', 'app_settings'] loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end
$$;
