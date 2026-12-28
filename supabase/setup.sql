-- =====================================================================
-- TEAM FILES - Supabase setup
-- Supabase > SQL Editor > New query > paste this whole file > Run.
-- Safe to run again: it never deletes your data.
-- Before the first run, put your own email in section 1.
--
-- Roles
--   Admin          full access to every project (emails in public.admins)
--   Project lead   per project: adds members, assigns tasks, locks files
--   Member         sees only projects they were added to
-- =====================================================================

-- 1. Admins (managed here in the SQL Editor, not from the web)
create table if not exists public.admins (
  email      text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
alter table public.admins drop column if exists is_super cascade;
alter table public.admins drop column if exists added_by;

insert into public.admins (email) values
  ('admin@example.com')
on conflict (email) do nothing;

create or replace function public.me() returns text
language sql stable as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where email = public.me());
$$;

-- 2. Tables
create table if not exists public.profiles (
  email      text primary key check (email = lower(email)),
  name       text not null default '' check (length(name) <= 60),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) > 0),
  code        text not null default 'TF' check (code ~ '^[A-Z0-9]{1,6}$'),
  task_seq    int  not null default 0,
  locked      boolean not null default false,
  created_by  text default public.me(),
  created_at  timestamptz not null default now()
);
alter table public.projects add column if not exists code text not null default 'TF';
alter table public.projects add column if not exists task_seq int not null default 0;
alter table public.projects drop column if exists is_private cascade;

create table if not exists public.project_members (
  project_id  uuid not null references public.projects(id) on delete cascade,
  email       text not null check (email = lower(email)),
  role        text not null default 'member' check (role in ('lead', 'member')),
  added_by    text default public.me(),
  created_at  timestamptz not null default now(),
  primary key (project_id, email)
);
alter table public.project_members add column if not exists role text not null default 'member';

create table if not exists public.groups (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  name        text not null check (length(trim(name)) > 0),
  color       text not null default '#2563eb',
  position    double precision not null default 0,
  locked      boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists public.files (
  id              uuid primary key default gen_random_uuid(),
  project_id      uuid not null references public.projects(id) on delete cascade,
  group_id        uuid not null references public.groups(id) on delete cascade,
  name            text not null check (length(trim(name)) > 0),
  note            text not null default '',
  locked          boolean not null default false,
  current_version int not null default 0,
  size            bigint not null default 0,
  mime            text not null default '',
  created_by      text default public.me(),
  created_at      timestamptz not null default now(),
  updated_by      text default public.me(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.file_versions (
  id             uuid primary key default gen_random_uuid(),
  file_id        uuid not null references public.files(id) on delete cascade,
  version        int not null,
  storage_path   text not null,
  original_name  text not null,
  size           bigint not null default 0,
  mime           text not null default '',
  uploaded_by    text default public.me(),
  created_at     timestamptz not null default now(),
  unique (file_id, version)
);

create table if not exists public.tasks (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  number      int  not null default 0,
  title       text not null check (length(trim(title)) > 0 and length(title) <= 200),
  description text not null default '',
  status      text not null default 'todo' check (status in ('todo', 'doing', 'review', 'done')),
  priority    text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  assignee    text check (assignee = lower(assignee)),
  due_date    date,
  position    double precision not null default 0,
  created_by  text default public.me(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  done_at     timestamptz,
  difficulty  text not null default 'medium',
  approved_by text,
  review_note text not null default ''
);
alter table public.tasks add column if not exists difficulty  text not null default 'medium';
alter table public.tasks add column if not exists approved_by text;
alter table public.tasks add column if not exists review_note text not null default '';
alter table public.tasks drop constraint if exists tasks_difficulty_check;
alter table public.tasks add constraint tasks_difficulty_check check (difficulty in ('easy', 'medium', 'complex', 'very_complex'));
alter table public.tasks drop constraint if exists tasks_review_note_check;
alter table public.tasks add constraint tasks_review_note_check check (length(review_note) <= 500);

create index if not exists groups_project_idx on public.groups(project_id);
create index if not exists files_project_idx  on public.files(project_id);
create index if not exists files_group_idx    on public.files(group_id);
create index if not exists versions_file_idx  on public.file_versions(file_id);
create index if not exists members_email_idx  on public.project_members(email);
create index if not exists tasks_project_idx  on public.tasks(project_id);

-- 3. Access helpers
drop function if exists public.is_super_admin() cascade;
drop function if exists public.can_see_project(uuid) cascade;
drop function if exists public.is_project_member(uuid) cascade;
drop function if exists public.project_has_locks(uuid) cascade;
drop function if exists public.guard_private() cascade;
drop function if exists public.guard_admins() cascade;

create or replace function public.project_role(pid uuid) returns text
language sql stable security definer set search_path = public as $$
  select case when public.is_admin() then 'admin'
    else (select role from public.project_members where project_id = pid and email = public.me()) end;
$$;

create or replace function public.can_see(pid uuid) returns boolean
language sql stable as $$ select public.project_role(pid) is not null $$;

-- admin, or lead of that project
create or replace function public.can_manage(pid uuid) returns boolean
language sql stable as $$ select coalesce(public.project_role(pid) in ('admin', 'lead'), false) $$;

create or replace function public.file_project(fid uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select project_id from public.files where id = fid;
$$;

create or replace function public.project_locked(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select locked from public.projects where id = pid), false);
$$;

create or replace function public.group_locked(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select g.locked or p.locked
    from public.groups g join public.projects p on p.id = g.project_id where g.id = gid), false);
$$;

create or replace function public.file_locked(fid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select f.locked or g.locked or p.locked
    from public.files f
    join public.groups g   on g.id = f.group_id
    join public.projects p on p.id = f.project_id
    where f.id = fid), false);
$$;

create or replace function public.group_has_locks(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.group_locked(gid) or exists (select 1 from public.files where group_id = gid and locked);
$$;

create or replace function public.my_role() returns text
language sql stable as $$ select case when public.is_admin() then 'admin' else 'member' end $$;

-- 4. Triggers
-- project create/lock/delete: admin only
-- security invoker on purpose: for a signed-in user current_user is 'authenticated';
-- it is 'postgres' only when the tasks trigger below bumps task_seq
create or replace function public.guard_project() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if not public.is_admin() and current_user <> 'postgres' then
    if tg_op = 'INSERT' then raise exception 'Chỉ quản trị viên được tạo dự án'; end if;
    if new.locked is distinct from old.locked then raise exception 'Chỉ quản trị viên được khóa dự án'; end if;
    if new.task_seq is distinct from old.task_seq then raise exception 'not_allowed'; end if;
  end if;
  new.code := upper(new.code);
  return new;
end $$;
drop trigger if exists guard_lock on public.projects;
drop trigger if exists guard_project on public.projects;
create trigger guard_project before insert or update on public.projects
  for each row execute function public.guard_project();

-- group/file lock: admin or lead
create or replace function public.guard_lock() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.can_manage(new.project_id) then
    if tg_op = 'INSERT' then new.locked := false;
    elsif new.locked is distinct from old.locked then
      raise exception 'Chỉ quản trị viên hoặc trưởng dự án được khóa';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_lock on public.groups;
create trigger guard_lock before insert or update on public.groups
  for each row execute function public.guard_lock();
drop trigger if exists guard_lock on public.files;
create trigger guard_lock before insert or update on public.files
  for each row execute function public.guard_lock();

create or replace function public.files_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select project_id from public.groups where id = new.group_id) is distinct from new.project_id then
    raise exception 'Nhóm này không thuộc dự án của tệp';
  end if;
  if not public.can_manage(new.project_id) and public.group_locked(new.group_id)
     and (tg_op = 'INSERT' or new.group_id is distinct from old.group_id) then
    raise exception 'Nhóm này đang khóa';
  end if;
  new.updated_at := now();
  new.updated_by := coalesce(nullif(public.me(), ''), new.updated_by);
  return new;
end $$;
drop trigger if exists files_before on public.files;
create trigger files_before before insert or update on public.files
  for each row execute function public.files_before();

-- leads add or remove plain members; only the admin names or removes a lead
create or replace function public.members_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if not public.is_admin() and old.role = 'lead' then raise exception 'Chỉ quản trị viên được bỏ trưởng dự án'; end if;
    return old;
  end if;
  new.email := lower(trim(new.email));
  new.added_by := coalesce(nullif(public.me(), ''), new.added_by);
  if not public.is_admin() and new.role = 'lead' and (tg_op = 'INSERT' or old.role <> 'lead') then
    raise exception 'Chỉ quản trị viên được chọn trưởng dự án';
  end if;
  return new;
end $$;
drop trigger if exists members_before on public.project_members;
create trigger members_before before insert or update or delete on public.project_members
  for each row execute function public.members_before();

-- task numbers per project (SPA-1, SPA-2...), assignee rules, timestamps
-- The lead (or the admin) runs the checklist: creates tasks, assigns them, sets difficulty,
-- due date and priority, and approves a task as done. The person a task is assigned to
-- moves it through To do, Doing and Review and edits its description. Nobody else edits it.
-- A lead's own tasks are approved by the admin.
create or replace function public.tasks_before() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  mgr boolean := public.can_manage(new.project_id);
  who text := public.me();
begin
  if tg_op = 'INSERT' then
    if not mgr then raise exception 'Chỉ trưởng dự án hoặc quản trị viên được tạo việc'; end if;
  else
    new.number := old.number; new.project_id := old.project_id; new.created_by := old.created_by;
    if not mgr then
      if old.assignee is distinct from who then
        raise exception 'Bạn chỉ sửa được việc đang giao cho mình';
      end if;
      if new.title is distinct from old.title or new.assignee is distinct from old.assignee
         or new.difficulty is distinct from old.difficulty or new.due_date is distinct from old.due_date
         or new.priority is distinct from old.priority or new.review_note is distinct from old.review_note then
        raise exception 'Chỉ trưởng dự án được đổi tên việc, người làm, độ khó, hạn và mức ưu tiên';
      end if;
      if new.status = 'done' or old.status = 'done' then
        raise exception 'Chỉ trưởng dự án được duyệt việc';
      end if;
    end if;
  end if;
  if new.assignee is not null then
    new.assignee := lower(trim(new.assignee));
    if not exists (select 1 from public.project_members where project_id = new.project_id and email = new.assignee)
       and not exists (select 1 from public.admins where email = new.assignee) then
      raise exception 'Người này chưa ở trong dự án';
    end if;
  end if;
  if new.status = 'done' and new.assignee is null then
    raise exception 'Việc này chưa giao cho ai nên chưa duyệt được';
  end if;
  if tg_op = 'INSERT' then
    update public.projects set task_seq = task_seq + 1 where id = new.project_id returning task_seq into new.number;
    new.created_by := coalesce(nullif(who, ''), new.created_by);
  end if;
  if new.status = 'done' then
    if tg_op = 'INSERT' or old.status <> 'done' then
      -- nobody signs off their own work, except the admin
      if new.assignee = who and not public.is_admin() then
        raise exception 'Việc của bạn phải do quản trị viên duyệt';
      end if;
      new.done_at := now(); new.approved_by := who;
    else
      new.done_at := old.done_at; new.approved_by := old.approved_by;
    end if;
  else
    new.done_at := null; new.approved_by := null;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists tasks_before on public.tasks;
create trigger tasks_before before insert or update on public.tasks
  for each row execute function public.tasks_before();

create or replace function public.profiles_before() returns trigger
language plpgsql as $$
begin
  new.email := public.me(); new.name := trim(new.name); new.updated_at := now();
  return new;
end $$;
drop trigger if exists profiles_before on public.profiles;
create trigger profiles_before before insert or update on public.profiles
  for each row execute function public.profiles_before();

-- 5. Row Level Security
alter table public.admins          enable row level security;
alter table public.profiles        enable row level security;
alter table public.projects        enable row level security;
alter table public.project_members enable row level security;
alter table public.groups          enable row level security;
alter table public.files           enable row level security;
alter table public.file_versions   enable row level security;
alter table public.tasks           enable row level security;

do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public'
    and tablename in ('admins','profiles','projects','project_members','groups','files','file_versions','tasks')
  loop execute format('drop policy %I on public.%I', r.policyname, r.tablename); end loop;
end $$;

create policy "a_select" on public.admins for select to authenticated using (true);

create policy "pr_select" on public.profiles for select to authenticated using (true);
create policy "pr_insert" on public.profiles for insert to authenticated with check (email = public.me());
create policy "pr_update" on public.profiles for update to authenticated using (email = public.me()) with check (email = public.me());

create policy "p_select" on public.projects for select to authenticated using (public.can_see(id));
create policy "p_insert" on public.projects for insert to authenticated with check (public.is_admin());
create policy "p_update" on public.projects for update to authenticated
  using (public.can_manage(id)) with check (public.can_manage(id));
create policy "p_delete" on public.projects for delete to authenticated using (public.is_admin());

create policy "m_select" on public.project_members for select to authenticated using (public.can_see(project_id));
create policy "m_insert" on public.project_members for insert to authenticated with check (public.can_manage(project_id));
create policy "m_update" on public.project_members for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "m_delete" on public.project_members for delete to authenticated using (public.can_manage(project_id));

create policy "g_select" on public.groups for select to authenticated using (public.can_see(project_id));
create policy "g_insert" on public.groups for insert to authenticated
  with check (public.can_see(project_id) and (public.can_manage(project_id) or not public.project_locked(project_id)));
create policy "g_update" on public.groups for update to authenticated
  using (public.can_see(project_id) and (public.can_manage(project_id) or not public.group_locked(id)))
  with check (public.can_see(project_id));
create policy "g_delete" on public.groups for delete to authenticated
  using (public.can_see(project_id) and (public.can_manage(project_id) or not public.group_has_locks(id)));

create policy "f_select" on public.files for select to authenticated using (public.can_see(project_id));
create policy "f_insert" on public.files for insert to authenticated
  with check (public.can_see(project_id) and (public.can_manage(project_id) or not public.group_locked(group_id)));
create policy "f_update" on public.files for update to authenticated
  using (public.can_see(project_id) and (public.can_manage(project_id) or not public.file_locked(id)))
  with check (public.can_see(project_id));
create policy "f_delete" on public.files for delete to authenticated
  using (public.can_see(project_id) and (public.can_manage(project_id) or not public.file_locked(id)));

create policy "v_select" on public.file_versions for select to authenticated
  using (public.can_see(public.file_project(file_id)));
create policy "v_insert" on public.file_versions for insert to authenticated
  with check (public.can_see(public.file_project(file_id))
    and (public.can_manage(public.file_project(file_id)) or not public.file_locked(file_id)));
create policy "v_delete" on public.file_versions for delete to authenticated
  using (public.can_see(public.file_project(file_id))
    and (public.can_manage(public.file_project(file_id)) or not public.file_locked(file_id)));

-- members see only the tasks assigned to them; the lead and the admin see the whole checklist
create policy "t_select" on public.tasks for select to authenticated
  using (public.can_manage(project_id) or (public.can_see(project_id) and assignee = public.me()));
create policy "t_insert" on public.tasks for insert to authenticated with check (public.can_manage(project_id));
create policy "t_update" on public.tasks for update to authenticated
  using (public.can_manage(project_id) or (public.can_see(project_id) and assignee = public.me()))
  with check (public.can_see(project_id));
create policy "t_delete" on public.tasks for delete to authenticated
  using (public.can_manage(project_id));

-- approved tasks per person, for the contributions board; no titles, so members still see only their own task details
create or replace function public.project_scores(p uuid)
returns table (assignee text, difficulty text, done_at timestamptz, due_date date)
language sql stable security definer set search_path = public as $$
  select t.assignee, t.difficulty, t.done_at, t.due_date from public.tasks t
  where t.project_id = p and t.status = 'done' and t.assignee is not null and public.can_see(p)
$$;
revoke all on function public.project_scores(uuid) from public;
grant execute on function public.project_scores(uuid) to authenticated;

grant usage on schema public to authenticated;
grant select on public.admins to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.projects, public.project_members,
  public.groups, public.files, public.file_versions, public.tasks to authenticated;
grant execute on function public.is_admin(), public.my_role(), public.project_role(uuid) to authenticated;

-- 6. Storage. Object path: <project_id>/<file_id>/v<n>-<random>
insert into storage.buckets (id, name, public, file_size_limit)
values ('team-files', 'team-files', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

create or replace function public.storage_path_ok(path text, for_write boolean) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  re  text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  p1  text := split_part(path, '/', 1);
  p2  text := split_part(path, '/', 2);
  fid uuid;
begin
  if p1 !~* re or p2 !~* re then return false; end if;
  fid := p2::uuid;
  if public.file_project(fid) is distinct from p1::uuid then return false; end if;
  if not public.can_see(p1::uuid) then return false; end if;
  if for_write and not public.can_manage(p1::uuid) and public.file_locked(fid) then return false; end if;
  return true;
end $$;

drop policy if exists "tf_select" on storage.objects;
drop policy if exists "tf_insert" on storage.objects;
drop policy if exists "tf_delete" on storage.objects;
create policy "tf_select" on storage.objects for select to authenticated
  using (bucket_id = 'team-files' and public.storage_path_ok(name, false));
create policy "tf_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'team-files' and public.storage_path_ok(name, true));
create policy "tf_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'team-files' and public.storage_path_ok(name, true));

-- 7. Realtime
do $$
declare t text;
begin
  foreach t in array array['projects','project_members','groups','files','file_versions','tasks','profiles'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
              when undefined_object then null;
    end;
  end loop;
end $$;

-- Done. "Success. No rows returned" means it worked.
