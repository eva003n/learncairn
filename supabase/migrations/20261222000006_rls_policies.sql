-- Row Level Security policies. Design notes: docs/DATABASE.md section 4.6.

alter table public.profiles enable row level security;
alter table public.instructors enable row level security;
alter table public.categories enable row level security;
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_contents enable row level security;
alter table public.lesson_resources enable row level security;
alter table public.enrollments enable row level security;

create policy "read own or instructor profile" on public.profiles for select
  to anon, authenticated using (role = 'instructor' or id = (select auth.uid()));
create policy "update own profile" on public.profiles for update
  to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "read instructors" on public.instructors for select
  to anon, authenticated using (true);
create policy "update own instructor details" on public.instructors for update
  to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "read categories" on public.categories for select
  to anon, authenticated using (true);

create policy "read published or own courses" on public.courses for select
  to anon, authenticated using (is_published or instructor_id = (select auth.uid()));
create policy "create own courses" on public.courses for insert
  to authenticated with check (instructor_id = (select auth.uid()));
create policy "update own courses" on public.courses for update
  to authenticated using (instructor_id = (select auth.uid()))
  with check (instructor_id = (select auth.uid()));
create policy "delete own drafts" on public.courses for delete
  to authenticated using (instructor_id = (select auth.uid()) and not is_published);

create policy "read visible or own modules" on public.modules for select
  to anon, authenticated using (
    (is_published and private.course_is_published(course_id))
    or private.owns_course(course_id));
create policy "create modules in own courses" on public.modules for insert
  to authenticated with check (private.owns_course(course_id));
create policy "update own modules" on public.modules for update
  to authenticated using (private.owns_course(course_id))
  with check (private.owns_course(course_id));
create policy "delete own modules" on public.modules for delete
  to authenticated using (private.owns_course(course_id));

create policy "read visible or own lessons" on public.lessons for select
  to anon, authenticated using (
    (is_published and private.module_is_visible(module_id))
    or private.owns_module(module_id));
create policy "create lessons in own modules" on public.lessons for insert
  to authenticated with check (private.owns_module(module_id));
create policy "update own lessons" on public.lessons for update
  to authenticated using (private.owns_module(module_id))
  with check (private.owns_module(module_id));
create policy "delete own lessons" on public.lessons for delete
  to authenticated using (private.owns_module(module_id));

create policy "read unlocked content" on public.lesson_contents for select
  to authenticated using (private.can_read_lesson(lesson_id));
create policy "update own content" on public.lesson_contents for update
  to authenticated using (private.owns_lesson(lesson_id))
  with check (private.owns_lesson(lesson_id));

create policy "read unlocked resources" on public.lesson_resources for select
  to authenticated using (private.can_read_lesson(lesson_id));
create policy "add resources to own lessons" on public.lesson_resources for insert
  to authenticated with check (private.owns_lesson(lesson_id));
create policy "delete own resources" on public.lesson_resources for delete
  to authenticated using (private.owns_lesson(lesson_id));

create policy "read own enrollments" on public.enrollments for select
  to authenticated using (learner_id = (select auth.uid()));
create policy "learners enroll themselves in published courses" on public.enrollments for insert
  to authenticated with check (
    learner_id = (select auth.uid())
    and private.is_learner()
    and private.course_is_published(course_id));
