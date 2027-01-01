-- Part 2 tables: progress, quizzes and the tutor. Design notes: docs/DATABASE.md section 7.1.

create table public.lesson_progress (
  learner_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (learner_id, lesson_id)
);

create table public.lesson_bookmarks (
  learner_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (learner_id, lesson_id)
);

create table public.lesson_notes (
  learner_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  body text not null default '' check (char_length(body) <= 5000),
  primary key (learner_id, lesson_id)
);

create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null unique references public.modules (id) on delete cascade,
  time_limit_minutes integer not null default 10 check (time_limit_minutes between 1 and 180),
  pass_mark integer not null default 70 check (pass_mark between 1 and 100),
  questions_per_attempt integer not null default 5 check (questions_per_attempt between 1 and 50),
  max_attempts integer default 3 check (max_attempts between 1 and 10), -- null means unlimited
  is_published boolean not null default false
);

-- Holds the correct answers, so only the course owner can ever read it.
create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  prompt text not null check (char_length(prompt) between 1 and 500),
  options text[] not null check (
    array_ndims(options) = 1 and cardinality(options) between 2 and 6
    and array_position(options, null) is null and array_position(options, '') is null
    and char_length(array_to_string(options, '')) <= 1800),
  correct_option integer not null,
  explanation text not null default '' check (char_length(explanation) <= 1000),
  created_at timestamptz not null default now(),
  check (correct_option between 1 and cardinality(options))
);

-- The settings are copied in, so a later edit can't change a running attempt.
create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  learner_id uuid not null references public.profiles (id) on delete cascade,
  started_at timestamptz not null,
  expires_at timestamptz not null,
  submitted_at timestamptz,
  question_count integer not null check (question_count > 0),
  pass_mark integer not null,
  correct_count integer,
  score integer,
  passed boolean,
  late_answer boolean not null default false,
  check (expires_at > started_at),
  check ((submitted_at is null) = (score is null) and (score is null) = (passed is null)
    and (score is null) = (correct_count is null))
);

-- A copy of each drawn question, in the order this learner sees it. It includes
-- the correct answer, so nobody can read it through the API.
create table public.quiz_attempt_questions (
  attempt_id uuid not null references public.quiz_attempts (id) on delete cascade,
  position integer not null,
  prompt text not null,
  options text[] not null,
  correct_option integer not null,
  explanation text not null,
  choice integer,
  primary key (attempt_id, position),
  check (choice between 1 and cardinality(options))
);

create table public.tutor_messages (
  id bigint generated always as identity primary key,
  learner_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 8000),
  source text check (char_length(source) <= 200),
  created_at timestamptz not null default now()
);

create table public.flashcard_sets (
  learner_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  cards jsonb not null check (jsonb_typeof(cards) = 'array' and pg_column_size(cards) <= 20000),
  primary key (learner_id, lesson_id)
);

-- Counts AI requests. Separate from the messages, so clearing a chat doesn't reset the limit.
create table public.tutor_requests (
  id bigint generated always as identity primary key,
  learner_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index lesson_progress_lesson_idx on public.lesson_progress (lesson_id);
create index lesson_bookmarks_lesson_idx on public.lesson_bookmarks (lesson_id);
create index lesson_notes_lesson_idx on public.lesson_notes (lesson_id);
create index quiz_questions_quiz_idx on public.quiz_questions (quiz_id);
create index quiz_attempts_learner_idx on public.quiz_attempts (learner_id, quiz_id);
create index quiz_attempts_quiz_idx on public.quiz_attempts (quiz_id);
-- A learner can have only one attempt open at a time for each quiz.
create unique index quiz_attempts_open_idx on public.quiz_attempts (quiz_id, learner_id)
  where submitted_at is null;
create index tutor_messages_thread_idx on public.tutor_messages (learner_id, lesson_id, id);
create index tutor_messages_lesson_idx on public.tutor_messages (lesson_id);
create index flashcard_sets_lesson_idx on public.flashcard_sets (lesson_id);
create index tutor_requests_learner_idx on public.tutor_requests (learner_id, created_at);
