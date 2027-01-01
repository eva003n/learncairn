-- Quiz engine. Design notes: docs/DATABASE.md section 7.2.
-- These functions run with elevated rights because learners can't read the answers.
-- Each one therefore checks the caller itself. Times use clock_timestamp(), which
-- keeps moving while a request waits for a lock; now() would not.

create function private.owns_quiz(qid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.quizzes where id = qid and private.owns_module(module_id))
$$;

create function private.can_study_lesson(lid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_learner() and private.can_read_lesson(lid)
$$;

-- A published quiz always has enough questions to fill an attempt.
create function private.check_quiz_ready() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.is_published and new.questions_per_attempt >
     (select count(*) from public.quiz_questions where quiz_id = new.id) then
    raise exception 'quiz_needs_questions' using errcode = 'check_violation';
  end if;
  return new;
end $$;

create trigger quizzes_ready before insert or update on public.quizzes
  for each row execute function private.check_quiz_ready();

create function private.check_question_removal() returns trigger
language plpgsql security definer set search_path = '' as $$
declare quiz public.quizzes;
begin
  -- When the whole quiz is being deleted, its row is already gone and nothing is checked.
  select * into quiz from public.quizzes where id = old.quiz_id for update;
  if quiz.is_published and quiz.questions_per_attempt >
     (select count(*) from public.quiz_questions where quiz_id = quiz.id) then
    raise exception 'quiz_needs_questions' using errcode = 'check_violation';
  end if;
  return null;
end $$;

create trigger quiz_questions_removal after delete on public.quiz_questions
  for each row execute function private.check_question_removal();

-- Grades the saved answers. Does nothing if the attempt is already graded.
create function private.grade_attempt(aid uuid) returns void
language sql security definer set search_path = '' as $$
  update public.quiz_attempts a
  set submitted_at = least(clock_timestamp(), a.expires_at),
      correct_count = r.n,
      score = floor(r.n * 100.0 / a.question_count),
      passed = r.n * 100 >= a.pass_mark * a.question_count
  from (select count(*) filter (where choice = correct_option)::integer as n
        from public.quiz_attempt_questions where attempt_id = aid) r
  where a.id = aid and a.submitted_at is null
$$;

-- Grades the caller's attempts that ran out while they were away.
create function public.close_expired_attempts() returns void
language plpgsql security definer set search_path = '' as $$
declare aid uuid;
begin
  for aid in select id from public.quiz_attempts
    where learner_id = (select auth.uid()) and submitted_at is null
      and expires_at <= clock_timestamp() for update
  loop
    perform private.grade_attempt(aid);
  end loop;
end $$;

-- Starts an attempt, or returns the one that is still open.
create function public.start_quiz_attempt(p_quiz_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  quiz public.quizzes;
  aid uuid;
  began timestamptz;
begin
  select q.* into quiz
  from public.quizzes q
  join public.modules m on m.id = q.module_id
  join public.courses c on c.id = m.course_id
  join public.enrollments e on e.course_id = c.id and e.learner_id = me
  where q.id = p_quiz_id and q.is_published and m.is_published and c.is_published
  for update of e; -- Two clicks at once take turns here.
  if quiz.id is null then raise exception 'quiz_not_available'; end if;

  perform public.close_expired_attempts();
  select id into aid from public.quiz_attempts
    where quiz_id = quiz.id and learner_id = me and submitted_at is null;
  if aid is not null then return aid; end if;
  if exists (select 1 from public.quiz_attempts
    where quiz_id = quiz.id and learner_id = me and passed) then
    raise exception 'quiz_already_passed';
  end if;
  if (select count(*) from public.quiz_attempts
    where quiz_id = quiz.id and learner_id = me) >= quiz.max_attempts then
    raise exception 'quiz_no_attempts_left';
  end if;

  began := clock_timestamp();
  insert into public.quiz_attempts (quiz_id, learner_id, started_at, expires_at, question_count, pass_mark)
  values (quiz.id, me, began, began + make_interval(mins => quiz.time_limit_minutes),
    quiz.questions_per_attempt, quiz.pass_mark)
  returning id into aid;

  insert into public.quiz_attempt_questions
    (attempt_id, position, prompt, options, correct_option, explanation)
  select aid, row_number() over (), d.prompt,
    array(select d.options[i] from unnest(d.shuffled) with ordinality as s(i, ord) order by ord),
    array_position(d.shuffled, d.correct_option), d.explanation
  from (
    select q.*, (select array_agg(i order by random())
      from generate_series(1, cardinality(q.options)) as i) as shuffled
    from public.quiz_questions q where q.quiz_id = quiz.id
    order by random() limit quiz.questions_per_attempt
  ) d;
  if (select count(*) from public.quiz_attempt_questions where attempt_id = aid)
     <> quiz.questions_per_attempt then
    raise exception 'quiz_not_available';
  end if;
  return aid;
end $$;

-- The only way a learner sees attempt questions. Right or wrong is added after
-- submission; correct answers and explanations only after a pass.
create function public.get_quiz_attempt(p_attempt_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.quiz_attempts;
begin
  perform public.close_expired_attempts();
  select * into a from public.quiz_attempts
    where id = p_attempt_id and learner_id = (select auth.uid());
  if a.id is null then return null; end if;
  return jsonb_build_object(
    'id', a.id,
    'quiz_id', a.quiz_id,
    'seconds_left', case when a.submitted_at is null
      then greatest(0, extract(epoch from a.expires_at - clock_timestamp())) end,
    'expires_at', a.expires_at,
    'submitted_at', a.submitted_at,
    'question_count', a.question_count,
    'pass_mark', a.pass_mark,
    'correct_count', a.correct_count,
    'score', a.score,
    'passed', a.passed,
    'late_answer', a.late_answer,
    'questions', (
      select jsonb_agg(
        jsonb_build_object('position', q.position, 'prompt', q.prompt,
          'options', to_jsonb(q.options), 'choice', q.choice)
        || case when a.submitted_at is null then '{}'::jsonb
           else jsonb_build_object('is_right', q.choice is not distinct from q.correct_option) end
        || case when a.passed is true
           then jsonb_build_object('correct_option', q.correct_option, 'explanation', q.explanation)
           else '{}'::jsonb end
        order by q.position)
      from public.quiz_attempt_questions q where q.attempt_id = a.id));
end $$;

-- Returns 'saved', 'late' (the time ran out first) or 'closed' (already submitted).
create function public.save_quiz_answer(p_attempt_id uuid, p_position integer, p_choice integer)
returns text
language plpgsql security definer set search_path = '' as $$
declare a public.quiz_attempts;
begin
  select * into a from public.quiz_attempts
    where id = p_attempt_id and learner_id = (select auth.uid()) for update;
  if a.id is null then raise exception 'attempt_not_found'; end if;
  if clock_timestamp() >= a.expires_at and (a.submitted_at is null or a.submitted_at = a.expires_at) then
    perform private.grade_attempt(a.id);
    update public.quiz_attempts set late_answer = true where id = a.id;
    return 'late';
  end if;
  if a.submitted_at is not null then return 'closed'; end if;
  update public.quiz_attempt_questions set choice = p_choice
    where attempt_id = a.id and position = p_position;
  if not found or p_choice is null then raise exception 'answer_not_valid'; end if;
  return 'saved';
end $$;

create function public.submit_quiz_attempt(p_attempt_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.quiz_attempts
    where id = p_attempt_id and learner_id = (select auth.uid()) for update;
  if not found then raise exception 'attempt_not_found'; end if;
  perform private.grade_attempt(p_attempt_id);
end $$;

-- Call before every AI request. Returns 'ok', 'limit' or 'denied'.
create function public.claim_tutor_request(p_lesson_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if not private.can_study_lesson(p_lesson_id) then return 'denied'; end if;
  perform 1 from public.profiles where id = me for update; -- Requests at once take turns.
  delete from public.tutor_requests where learner_id = me and created_at < clock_timestamp() - interval '1 day';
  if (select count(*) from public.tutor_requests where learner_id = me) >= 25
    or (select count(*) from public.tutor_requests where learner_id = me
        and created_at > clock_timestamp() - interval '1 minute') >= 4 then
    return 'limit';
  end if;
  insert into public.tutor_requests (learner_id, created_at) values (me, clock_timestamp());
  return 'ok';
end $$;
