-- Tables. Design notes: docs/DATABASE.md section 4.1.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('learner', 'instructor')),
  display_name text not null check (char_length(display_name) between 1 and 80),
  created_at timestamptz not null default now()
);

create table public.instructors (
  id uuid primary key references public.profiles (id) on delete cascade,
  headline text not null default '' check (char_length(headline) <= 120),
  bio text not null default '' check (char_length(bio) <= 2000)
);

create table public.categories (
  slug text primary key,
  name text not null unique
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null default auth.uid()
    references public.instructors (id) on delete restrict,
  category_slug text not null references public.categories (slug),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 3 and 120),
  summary text not null check (char_length(summary) between 1 and 300),
  description text not null default '' check (char_length(description) <= 5000),
  level text not null check (level in ('beginner', 'intermediate', 'advanced')),
  is_published boolean not null default false,
  enrollment_count integer not null default 0 check (enrollment_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search tsvector generated always as
    (to_tsvector('english', title || ' ' || summary)) stored
);

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  position integer not null check (position > 0),
  is_published boolean not null default false,
  unique (course_id, position) deferrable initially immediate
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  position integer not null check (position > 0),
  is_published boolean not null default false,
  unique (module_id, position) deferrable initially immediate
);

create table public.lesson_contents (
  lesson_id uuid primary key references public.lessons (id) on delete cascade,
  body_markdown text not null default '' check (char_length(body_markdown) <= 100000),
  video_url text check (video_url ~ '^https://')
);

create table public.lesson_resources (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 200),
  mime_type text not null,
  size_bytes integer not null check (size_bytes between 1 and 10485760),
  created_at timestamptz not null default now(),
  check (storage_path like lesson_id::text || '/%')
);

create table public.enrollments (
  learner_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete restrict,
  enrolled_at timestamptz not null default now(),
  primary key (learner_id, course_id) -- prevent duplicate learner enrollments to the same course
);

create index courses_search_idx on public.courses using gin (search);
create index courses_instructor_idx on public.courses (instructor_id);
create index courses_catalog_idx on public.courses (category_slug, level) where is_published;
create index lesson_resources_lesson_idx on public.lesson_resources (lesson_id);
create index enrollments_course_idx on public.enrollments (course_id);

insert into public.categories (slug, name) values
  ('programming', 'Programming'),
  ('data', 'Data'),
  ('design', 'Design'),
  ('business', 'Business'),
  ('languages', 'Languages');
