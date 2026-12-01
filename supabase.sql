-- =========================================================
-- TÂM HỒN ĂN UỐNG – dán toàn bộ file này vào Supabase > SQL Editor > Run
-- Chạy lại nhiều lần cũng không sao (an toàn).
-- =========================================================

-- 1) NHÓM (mỗi nhà là 1 nhóm, dùng chung tủ lạnh/thực đơn)
create table if not exists public.tamhon_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Nhà mình',
  invite_code text not null unique default upper(substr(md5(random()::text), 1, 6)),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 2) THÀNH VIÊN NHÓM
create table if not exists public.tamhon_members (
  group_id uuid not null references public.tamhon_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  email text,
  role text not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

-- 3) LỜI MỜI BẰNG EMAIL (người được mời đăng nhập là tự vào nhóm)
create table if not exists public.tamhon_invites (
  group_id uuid not null references public.tamhon_groups(id) on delete cascade,
  email text not null,
  invited_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (group_id, email)
);

-- 4) DỮ LIỆU APP: đồ trong tủ, công thức, bữa ăn, đồ cần mua thêm
--    kind = 'item' | 'recipe' | 'meal' | 'shop' | 'setting'
create table if not exists public.tamhon_docs (
  group_id uuid not null references public.tamhon_groups(id) on delete cascade,
  id text not null,
  kind text not null,
  data jsonb not null default '{}'::jsonb,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (group_id, id)
);
create index if not exists tamhon_docs_updated_idx on public.tamhon_docs (group_id, updated_at);

-- Giờ cập nhật luôn lấy theo đồng hồ máy chủ (tránh lệch giờ giữa các điện thoại)
create or replace function public.tamhon_touch()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
drop trigger if exists tamhon_docs_touch on public.tamhon_docs;
create trigger tamhon_docs_touch before insert or update on public.tamhon_docs
  for each row execute function public.tamhon_touch();

-- ---------- Hàm kiểm tra "tôi có thuộc nhóm này không" ----------
create or replace function public.tamhon_is_member(g uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tamhon_members m where m.group_id = g and m.user_id = auth.uid());
$$;

-- ---------- BẬT ROW LEVEL SECURITY CHO MỌI BẢNG ----------
alter table public.tamhon_groups  enable row level security;
alter table public.tamhon_members enable row level security;
alter table public.tamhon_invites enable row level security;
alter table public.tamhon_docs    enable row level security;

-- Nhóm: chỉ thành viên xem/sửa tên; chỉ người tạo xoá
drop policy if exists tamhon_groups_select on public.tamhon_groups;
create policy tamhon_groups_select on public.tamhon_groups for select to authenticated
  using (public.tamhon_is_member(id));
drop policy if exists tamhon_groups_update on public.tamhon_groups;
create policy tamhon_groups_update on public.tamhon_groups for update to authenticated
  using (public.tamhon_is_member(id)) with check (public.tamhon_is_member(id));
drop policy if exists tamhon_groups_delete on public.tamhon_groups;
create policy tamhon_groups_delete on public.tamhon_groups for delete to authenticated
  using (created_by = auth.uid());
-- (tạo nhóm đi qua hàm tamhon_create_group bên dưới)

-- Thành viên: xem danh sách nhóm mình; tự rời nhóm
drop policy if exists tamhon_members_select on public.tamhon_members;
create policy tamhon_members_select on public.tamhon_members for select to authenticated
  using (public.tamhon_is_member(group_id));
drop policy if exists tamhon_members_delete on public.tamhon_members;
create policy tamhon_members_delete on public.tamhon_members for delete to authenticated
  using (user_id = auth.uid());

-- Lời mời: thành viên nhóm xem/tạo/xoá lời mời của nhóm
drop policy if exists tamhon_invites_all on public.tamhon_invites;
create policy tamhon_invites_all on public.tamhon_invites for all to authenticated
  using (public.tamhon_is_member(group_id)) with check (public.tamhon_is_member(group_id));

-- Dữ liệu: chỉ thành viên nhóm đọc/ghi
drop policy if exists tamhon_docs_all on public.tamhon_docs;
create policy tamhon_docs_all on public.tamhon_docs for all to authenticated
  using (public.tamhon_is_member(group_id)) with check (public.tamhon_is_member(group_id));

-- ---------- HÀM: tạo nhóm mới (người tạo tự thành chủ nhóm) ----------
create or replace function public.tamhon_create_group(p_name text)
returns public.tamhon_groups language plpgsql security definer set search_path = public as $$
declare g public.tamhon_groups;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập'; end if;
  insert into public.tamhon_groups(name, created_by) values (coalesce(nullif(trim(p_name),''),'Nhà mình'), auth.uid()) returning * into g;
  insert into public.tamhon_members(group_id, user_id, email, role) values (g.id, auth.uid(), auth.jwt()->>'email', 'owner');
  return g;
end $$;

-- ---------- HÀM: vào nhóm bằng mã mời ----------
create or replace function public.tamhon_join_group(p_code text)
returns public.tamhon_groups language plpgsql security definer set search_path = public as $$
declare g public.tamhon_groups;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập'; end if;
  select * into g from public.tamhon_groups where invite_code = upper(trim(p_code));
  if g.id is null then raise exception 'Mã mời không đúng'; end if;
  insert into public.tamhon_members(group_id, user_id, email) values (g.id, auth.uid(), auth.jwt()->>'email')
  on conflict do nothing;
  return g;
end $$;

-- ---------- HÀM: nhận các lời mời gửi tới email của mình ----------
create or replace function public.tamhon_accept_invites()
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if auth.uid() is null then return 0; end if;
  insert into public.tamhon_members(group_id, user_id, email)
    select i.group_id, auth.uid(), i.email from public.tamhon_invites i
    where lower(i.email) = lower(auth.jwt()->>'email')
  on conflict do nothing;
  get diagnostics n = row_count;
  delete from public.tamhon_invites where lower(email) = lower(auth.jwt()->>'email');
  return n;
end $$;

revoke all on function public.tamhon_create_group(text) from anon;
revoke all on function public.tamhon_join_group(text) from anon;
revoke all on function public.tamhon_accept_invites() from anon;
grant execute on function public.tamhon_create_group(text) to authenticated;
grant execute on function public.tamhon_join_group(text) to authenticated;
grant execute on function public.tamhon_accept_invites() to authenticated;
grant execute on function public.tamhon_is_member(uuid) to authenticated;

grant select, update, delete on public.tamhon_groups to authenticated;
grant select, delete on public.tamhon_members to authenticated;
grant select, insert, update, delete on public.tamhon_invites to authenticated;
grant select, insert, update, delete on public.tamhon_docs to authenticated;
