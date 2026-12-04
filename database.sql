-- ============================================================
-- Vistula Task Manager Extended - database schema
-- Author: Murat Açıkgöz (student ID 79865)
-- Target: Supabase (PostgreSQL), separate demonstration project
-- ============================================================

-- 1. Tables ---------------------------------------------------

create table if not exists public.categories (
    id   bigint generated always as identity primary key,
    name text   not null check (length(trim(name)) > 0)
);

create table if not exists public.tasks (
    id          bigint generated always as identity primary key,
    title       text    not null check (length(trim(title)) > 0),
    description text,
    completed   boolean not null default false,
    -- one-to-many: one category -> many tasks
    category_id bigint  references public.categories (id) on delete set null
);

-- Speeds up filtering tasks by category (GET /tasks?category_id=eq.X)
create index if not exists tasks_category_id_idx on public.tasks (category_id);

-- 2. API access (Data API roles) ------------------------------
-- The project does not expose new tables automatically, so the
-- privileges needed by the frontend are granted explicitly.

grant usage on schema public to anon, authenticated;
grant select, insert on public.categories to anon, authenticated;
grant select, insert, update, delete on public.tasks to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- 3. Row Level Security ---------------------------------------
-- The demo app runs in the browser with the public "anon" key only.
-- RLS is enabled and explicit policies allow the demo operations.
-- No service_role key or database password is ever used by the frontend.

alter table public.categories enable row level security;
alter table public.tasks      enable row level security;

drop policy if exists "categories_select_public" on public.categories;
drop policy if exists "categories_insert_public" on public.categories;
create policy "categories_select_public" on public.categories
    for select to anon, authenticated using (true);
create policy "categories_insert_public" on public.categories
    for insert to anon, authenticated with check (length(trim(name)) > 0);

drop policy if exists "tasks_select_public" on public.tasks;
drop policy if exists "tasks_insert_public" on public.tasks;
drop policy if exists "tasks_update_public" on public.tasks;
drop policy if exists "tasks_delete_public" on public.tasks;
create policy "tasks_select_public" on public.tasks
    for select to anon, authenticated using (true);
create policy "tasks_insert_public" on public.tasks
    for insert to anon, authenticated with check (length(trim(title)) > 0);
create policy "tasks_update_public" on public.tasks
    for update to anon, authenticated using (true) with check (length(trim(title)) > 0);
create policy "tasks_delete_public" on public.tasks
    for delete to anon, authenticated using (true);

-- 4. Sample data ----------------------------------------------

insert into public.categories (name) values
    ('University'), ('Work'), ('Personal');

insert into public.tasks (title, description, completed, category_id) values
    ('Prepare Team Project presentation', 'Topic A10 - Cross-Platform Mobile Applications', false,
        (select id from public.categories where name = 'University')),
    ('Submit Engineering Diploma forms', '01A, 03A and 04A as one ZIP file', true,
        (select id from public.categories where name = 'University')),
    ('Read the plagiarism guidelines (02A)', null, false,
        (select id from public.categories where name = 'University')),
    ('Update CV', 'Add AI projects', false,
        (select id from public.categories where name = 'Work')),
    ('Buy groceries', 'Milk, bread, fruit', true,
        (select id from public.categories where name = 'Personal'));
