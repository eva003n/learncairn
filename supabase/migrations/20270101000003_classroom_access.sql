-- Part 2 grants and Row Level Security. Design notes: docs/DATABASE.md section 7.3.

revoke all on public.lesson_progress, public.lesson_bookmarks, public.lesson_notes,
  public.quizzes, public.quiz_questions, public.quiz_attempts, public.quiz_attempt_questions,
  public.tutor_messages, public.flashcard_sets, public.tutor_requests from anon, authenticated;
revoke execute on function
  public.close_expired_attempts(), public.start_quiz_attempt(uuid), public.get_quiz_attempt(uuid),
  public.save_quiz_answer(uuid, integer, integer), public.submit_quiz_attempt(uuid),
  public.claim_tutor_request(uuid),
  private.owns_quiz(uuid), private.can_study_lesson(uuid), private.grade_attempt(uuid),
  private.check_quiz_ready(), private.check_question_removal()
  from public, anon, authenticated;

grant execute on function
  public.close_expired_attempts(), public.start_quiz_attempt(uuid), public.get_quiz_attempt(uuid),
  public.save_quiz_answer(uuid, integer, integer), public.submit_quiz_attempt(uuid),
  public.claim_tutor_request(uuid),
  private.owns_quiz(uuid), private.can_study_lesson(uuid)
  to authenticated;

grant select, delete, insert (lesson_id) on public.lesson_progress, public.lesson_bookmarks to authenticated;
grant select, insert (lesson_id, body), update (lesson_id, body) on public.lesson_notes to authenticated;
grant select, insert (lesson_id, cards), update (lesson_id, cards) on public.flashcard_sets to authenticated;
grant select, delete, insert (lesson_id, role, content, source) on public.tutor_messages to authenticated;

grant select on public.quizzes to anon, authenticated;
grant insert (module_id),
  update (time_limit_minutes, pass_mark, questions_per_attempt, max_attempts, is_published)
  on public.quizzes to authenticated;
grant select, delete, insert (quiz_id, prompt, options, correct_option, explanation),
  update (prompt, options, correct_option, explanation) on public.quiz_questions to authenticated;
-- Attempts change only through the functions. Nobody gets quiz_attempt_questions or tutor_requests.
grant select on public.quiz_attempts to authenticated;

alter table public.lesson_progress enable row level security;
alter table public.lesson_bookmarks enable row level security;
alter table public.lesson_notes enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.quiz_attempt_questions enable row level security;
alter table public.tutor_messages enable row level security;
alter table public.flashcard_sets enable row level security;
alter table public.tutor_requests enable row level security;

create policy "read own progress" on public.lesson_progress for select
  to authenticated using (learner_id = (select auth.uid()));
create policy "complete unlocked lessons" on public.lesson_progress for insert
  to authenticated with check (learner_id = (select auth.uid()) and private.can_study_lesson(lesson_id));
create policy "undo own progress" on public.lesson_progress for delete
  to authenticated using (learner_id = (select auth.uid()));

create policy "read own bookmarks" on public.lesson_bookmarks for select
  to authenticated using (learner_id = (select auth.uid()));
create policy "bookmark unlocked lessons" on public.lesson_bookmarks for insert
  to authenticated with check (learner_id = (select auth.uid()) and private.can_study_lesson(lesson_id));
create policy "remove own bookmarks" on public.lesson_bookmarks for delete
  to authenticated using (learner_id = (select auth.uid()));

create policy "read own notes" on public.lesson_notes for select
  to authenticated using (learner_id = (select auth.uid()));
create policy "add notes to unlocked lessons" on public.lesson_notes for insert
  to authenticated with check (learner_id = (select auth.uid()) and private.can_study_lesson(lesson_id));
create policy "edit own notes" on public.lesson_notes for update
  to authenticated using (learner_id = (select auth.uid()))
  with check (learner_id = (select auth.uid()) and private.can_study_lesson(lesson_id));

create policy "read own flashcards" on public.flashcard_sets for select
  to authenticated using (learner_id = (select auth.uid()));
create policy "add flashcards to unlocked lessons" on public.flashcard_sets for insert
  to authenticated with check (learner_id = (select auth.uid()) and private.can_study_lesson(lesson_id));
create policy "replace own flashcards" on public.flashcard_sets for update
  to authenticated using (learner_id = (select auth.uid()))
  with check (learner_id = (select auth.uid()) and private.can_study_lesson(lesson_id));

create policy "read own chat" on public.tutor_messages for select
  to authenticated using (learner_id = (select auth.uid()));
create policy "chat in unlocked lessons" on public.tutor_messages for insert
  to authenticated with check (learner_id = (select auth.uid()) and private.can_study_lesson(lesson_id));
create policy "clear own chat" on public.tutor_messages for delete
  to authenticated using (learner_id = (select auth.uid()));

create policy "read visible or own quizzes" on public.quizzes for select
  to anon, authenticated using (
    (is_published and private.module_is_visible(module_id)) or private.owns_module(module_id));
create policy "add quizzes to own modules" on public.quizzes for insert
  to authenticated with check (private.owns_module(module_id));
create policy "update own quizzes" on public.quizzes for update
  to authenticated using (private.owns_module(module_id)) with check (private.owns_module(module_id));

create policy "read own questions" on public.quiz_questions for select
  to authenticated using (private.owns_quiz(quiz_id));
create policy "add own questions" on public.quiz_questions for insert
  to authenticated with check (private.owns_quiz(quiz_id));
create policy "update own questions" on public.quiz_questions for update
  to authenticated using (private.owns_quiz(quiz_id)) with check (private.owns_quiz(quiz_id));
create policy "delete own questions" on public.quiz_questions for delete
  to authenticated using (private.owns_quiz(quiz_id));

create policy "read own attempts" on public.quiz_attempts for select
  to authenticated using (learner_id = (select auth.uid()));
