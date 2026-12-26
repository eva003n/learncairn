-- Grants. Design notes: docs/DATABASE.md section 4.5.
-- Grants decide which operations are possible at all. Policies then decide which rows. Both must allow a request.

revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;

grant usage on schema private to anon, authenticated;
grant execute on function
  private.is_learner(), private.owns_course(uuid), private.owns_module(uuid),
  private.owns_lesson(uuid), private.course_is_published(uuid),
  private.module_is_visible(uuid), private.can_read_lesson(uuid),
  private.lesson_id_from_path(text)
  to anon, authenticated;
grant execute on function
  public.reorder_modules(uuid, uuid[]), public.reorder_lessons(uuid, uuid[])
  to authenticated;

grant select on public.profiles, public.instructors, public.categories,
  public.courses, public.modules, public.lessons to anon, authenticated;
grant select on public.lesson_contents, public.lesson_resources,
  public.enrollments to authenticated;
g
grant update (display_name) on public.profiles to authenticated;
grant update (headline, bio) on public.instructors to authenticated;

grant insert (title, slug, summary, description, category_slug, level),
  update (title, summary, description, category_slug, level, is_published),
  delete on public.courses to authenticated;
grant insert (course_id, title), update (title, position, is_published),
  delete on public.modules to authenticated;
grant insert (module_id, title), update (title, position, is_published),
  delete on public.lessons to authenticated;
grant update (body_markdown, video_url) on public.lesson_contents to authenticated;
grant insert (lesson_id, storage_path, file_name, mime_type, size_bytes),
  delete on public.lesson_resources to authenticated;
grant insert (course_id) on public.enrollments to authenticated;

grant all on all tables in schema public to service_role;
