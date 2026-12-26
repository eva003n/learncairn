-- File storage. Design notes: docs/DATABASE.md section 4.7.
-- The bucket is private, limited to 10 MB per file and to the listed types.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lesson-resources', 'lesson-resources', false, 10485760, array[
  'application/pdf', 'application/zip', 'text/plain', 'text/csv', 'image/png', 'image/jpeg']);

create policy "read unlocked files" on storage.objects for select
  to authenticated using (bucket_id = 'lesson-resources'
    and private.can_read_lesson(private.lesson_id_from_path(name)));
create policy "upload to own lessons" on storage.objects for insert
  to authenticated with check (bucket_id = 'lesson-resources'
    and private.owns_lesson(private.lesson_id_from_path(name)));
create policy "delete own files" on storage.objects for delete
  to authenticated using (bucket_id = 'lesson-resources'
    and private.owns_lesson(private.lesson_id_from_path(name)));
