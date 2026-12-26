-- Triggers. Design notes: docs/DATABASE.md section 4.2.

create schema private;

-- Create the profile on signup. Signup metadata is user-controlled, so anything
-- other than exactly 'instructor' becomes a learner.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  new_role text := case when new.raw_user_meta_data ->> 'role' = 'instructor'
                        then 'instructor' else 'learner' end;
begin
  insert into public.profiles (id, role, display_name)
  values (new.id, new_role, coalesce(
    nullif(left(trim(new.raw_user_meta_data ->> 'display_name'), 80), ''), 'New member'));
  if new_role = 'instructor' then
    insert into public.instructors (id) values (new.id);
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- New modules and lessons go to the end of their list.
create function private.set_module_position() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select coalesce(max(m.position), 0) + 1 into new.position
  from public.modules m where m.course_id = new.course_id;
  return new;
end $$;

create trigger modules_position before insert on public.modules
  for each row execute function private.set_module_position();

create function private.set_lesson_position() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select coalesce(max(l.position), 0) + 1 into new.position
  from public.lessons l where l.module_id = new.module_id;
  return new;
end $$;

create trigger lessons_position before insert on public.lessons
  for each row execute function private.set_lesson_position();

-- Every lesson starts with an empty content row, so the app only ever updates it.
create function private.create_lesson_content() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.lesson_contents (lesson_id) values (new.id);
  return new;
end $$;

create trigger lessons_content after insert on public.lessons
  for each row execute function private.create_lesson_content();

create function private.sync_enrollment_count() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.courses set enrollment_count = enrollment_count + 1 where id = new.course_id;
  else
    update public.courses set enrollment_count = enrollment_count - 1 where id = old.course_id;
  end if;
  return null;
end $$;

create trigger enrollments_count after insert or delete on public.enrollments
  for each row execute function private.sync_enrollment_count();

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Lists columns so that a new enrollment doesn't count as a course edit.
create trigger courses_updated_at
  before update of title, summary, description, category_slug, level, is_published
  on public.courses for each row execute function private.touch_updated_at();
