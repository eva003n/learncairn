-- Access helpers. Design notes: docs/DATABASE.md section 4.3.
-- Policies on `modules` and `lessons` pass the parent ID to these helpers. Looking up the row's own ID would fail during `insert ... returning`, because the new row isn't visible to the helper yet.

create function private.is_learner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
    where id = (select auth.uid()) and role = 'learner')
$$;

create function private.owns_course(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.courses
    where id = cid and instructor_id = (select auth.uid()))
$$;

create function private.owns_module(mid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.modules
    where id = mid and private.owns_course(course_id))
$$;

create function private.owns_lesson(lid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lessons
    where id = lid and private.owns_module(module_id))
$$;

create function private.course_is_published(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.courses where id = cid and is_published)
$$;

create function private.module_is_visible(mid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.modules
    where id = mid and is_published and private.course_is_published(course_id))
$$;

-- The rule that protects locked content.
create function private.can_read_lesson(lid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.owns_lesson(lid) or exists (
    select 1
    from public.lessons l
    join public.modules m on m.id = l.module_id
    join public.courses c on c.id = m.course_id
    join public.enrollments e on e.course_id = c.id
    where l.id = lid
      and l.is_published and m.is_published and c.is_published
      and e.learner_id = (select auth.uid()))
$$;

-- Storage paths are '{lesson_id}/{random_id}'. A path that doesn't start with a
-- real lesson ID gets no access, instead of raising a cast error.
create function private.lesson_id_from_path(path text) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.lessons where id::text = split_part(path, '/', 1)
$$;
