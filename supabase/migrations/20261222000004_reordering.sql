-- Reordering. Design notes: docs/DATABASE.md section 4.4.
-- These run with the caller's own permissions, so RLS still applies.

create function public.reorder_modules(p_course_id uuid, p_ids uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
declare changed integer;
begin
  update public.modules m set position = o.ord
  from unnest(p_ids) with ordinality as o(id, ord)
  where m.id = o.id and m.course_id = p_course_id;
  get diagnostics changed = row_count;
  if changed <> cardinality(p_ids) or changed <>
     (select count(*) from public.modules where course_id = p_course_id) then
    raise exception 'The list must contain every module in your course exactly once';
  end if;
end $$;

create function public.reorder_lessons(p_module_id uuid, p_ids uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
declare changed integer;
begin
  update public.lessons l set position = o.ord
  from unnest(p_ids) with ordinality as o(id, ord)
  where l.id = o.id and l.module_id = p_module_id;
  get diagnostics changed = row_count;
  if changed <> cardinality(p_ids) or changed <>
     (select count(*) from public.lessons where module_id = p_module_id) then
    raise exception 'The list must contain every lesson in your module exactly once';
  end if;
end $$;
