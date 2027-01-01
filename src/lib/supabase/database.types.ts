// Matches supabase/migrations. After changing a migration, regenerate with:
//   pnpm dlx supabase gen types typescript --project-id <ref> --schema public
export type Role = "learner" | "instructor";
export type Level = "beginner" | "intermediate" | "advanced";

/** What get_quiz_attempt returns. The optional fields appear only once the learner may see them. */
export type QuizAttempt = {
  id: string;
  quiz_id: string;
  seconds_left: number | null;
  expires_at: string;
  submitted_at: string | null;
  question_count: number;
  pass_mark: number;
  correct_count: number | null;
  score: number | null;
  passed: boolean | null;
  late_answer: boolean;
  questions: {
    position: number;
    prompt: string;
    options: string[];
    choice: number | null;
    is_right?: boolean;
    correct_option?: number;
    explanation?: string;
  }[];
};

type Table<Row, Insert, Update, Relationships extends unknown[] = []> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: Relationships;
};

type Relation<
  Name extends string,
  Column extends string,
  Target extends string,
  OneToOne extends boolean = false,
  TargetColumn extends string = "id",
> = {
  foreignKeyName: Name;
  columns: [Column];
  isOneToOne: OneToOne;
  referencedRelation: Target;
  referencedColumns: [TargetColumn];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        { id: string; role: Role; display_name: string; created_at: string },
        never,
        { display_name?: string }
      >;
      instructors: Table<
        { id: string; headline: string; bio: string },
        never,
        { headline?: string; bio?: string },
        [Relation<"instructors_id_fkey", "id", "profiles", true>]
      >;
      categories: Table<{ slug: string; name: string }, never, never>;
      courses: Table<
        {
          id: string;
          instructor_id: string;
          category_slug: string;
          slug: string;
          title: string;
          summary: string;
          description: string;
          level: Level;
          is_published: boolean;
          enrollment_count: number;
          created_at: string;
          updated_at: string;
          search: unknown;
        },
        { title: string; slug: string; summary: string; description?: string; category_slug: string; level: Level },
        {
          title?: string;
          summary?: string;
          description?: string;
          category_slug?: string;
          level?: Level;
          is_published?: boolean;
        },
        [
          Relation<"courses_instructor_id_fkey", "instructor_id", "instructors">,
          Relation<"courses_category_slug_fkey", "category_slug", "categories", false, "slug">,
        ]
      >;
      modules: Table<
        { id: string; course_id: string; title: string; position: number; is_published: boolean },
        { course_id: string; title: string },
        { title?: string; is_published?: boolean },
        [Relation<"modules_course_id_fkey", "course_id", "courses">]
      >;
      lessons: Table<
        { id: string; module_id: string; title: string; position: number; is_published: boolean },
        { module_id: string; title: string },
        { title?: string; is_published?: boolean },
        [Relation<"lessons_module_id_fkey", "module_id", "modules">]
      >;
      lesson_contents: Table<
        { lesson_id: string; body_markdown: string; video_url: string | null },
        never,
        { body_markdown?: string; video_url?: string | null },
        [Relation<"lesson_contents_lesson_id_fkey", "lesson_id", "lessons", true>]
      >;
      lesson_resources: Table<
        {
          id: string;
          lesson_id: string;
          storage_path: string;
          file_name: string;
          mime_type: string;
          size_bytes: number;
          created_at: string;
        },
        { lesson_id: string; storage_path: string; file_name: string; mime_type: string; size_bytes: number },
        never,
        [Relation<"lesson_resources_lesson_id_fkey", "lesson_id", "lessons">]
      >;
      enrollments: Table<
        { learner_id: string; course_id: string; enrolled_at: string },
        { course_id: string },
        never,
        [
          Relation<"enrollments_course_id_fkey", "course_id", "courses">,
          Relation<"enrollments_learner_id_fkey", "learner_id", "profiles">,
        ]
      >;
      lesson_progress: Table<
        { learner_id: string; lesson_id: string; completed_at: string },
        { lesson_id: string },
        never,
        [Relation<"lesson_progress_lesson_id_fkey", "lesson_id", "lessons">]
      >;
      lesson_bookmarks: Table<
        { learner_id: string; lesson_id: string; created_at: string },
        { lesson_id: string },
        never,
        [Relation<"lesson_bookmarks_lesson_id_fkey", "lesson_id", "lessons">]
      >;
      lesson_notes: Table<
        { learner_id: string; lesson_id: string; body: string },
        { lesson_id: string; body: string },
        { body?: string },
        [Relation<"lesson_notes_lesson_id_fkey", "lesson_id", "lessons">]
      >;
      quizzes: Table<
        {
          id: string;
          module_id: string;
          time_limit_minutes: number;
          pass_mark: number;
          questions_per_attempt: number;
          max_attempts: number | null;
          is_published: boolean;
        },
        { module_id: string },
        {
          time_limit_minutes?: number;
          pass_mark?: number;
          questions_per_attempt?: number;
          max_attempts?: number | null;
          is_published?: boolean;
        },
        [Relation<"quizzes_module_id_fkey", "module_id", "modules", true>]
      >;
      quiz_questions: Table<
        {
          id: string;
          quiz_id: string;
          prompt: string;
          options: string[];
          correct_option: number;
          explanation: string;
          created_at: string;
        },
        { quiz_id: string; prompt: string; options: string[]; correct_option: number; explanation?: string },
        { prompt?: string; options?: string[]; correct_option?: number; explanation?: string },
        [Relation<"quiz_questions_quiz_id_fkey", "quiz_id", "quizzes">]
      >;
      quiz_attempts: Table<
        {
          id: string;
          quiz_id: string;
          learner_id: string;
          started_at: string;
          expires_at: string;
          submitted_at: string | null;
          question_count: number;
          pass_mark: number;
          correct_count: number | null;
          score: number | null;
          passed: boolean | null;
          late_answer: boolean;
        },
        never,
        never,
        [Relation<"quiz_attempts_quiz_id_fkey", "quiz_id", "quizzes">]
      >;
      tutor_messages: Table<
        {
          id: number;
          learner_id: string;
          lesson_id: string;
          role: "user" | "assistant";
          content: string;
          source: string | null;
          created_at: string;
        },
        { lesson_id: string; role: "user" | "assistant"; content: string; source?: string | null },
        never,
        [Relation<"tutor_messages_lesson_id_fkey", "lesson_id", "lessons">]
      >;
      flashcard_sets: Table<
        { learner_id: string; lesson_id: string; cards: unknown },
        { lesson_id: string; cards: unknown },
        { cards?: unknown },
        [Relation<"flashcard_sets_lesson_id_fkey", "lesson_id", "lessons">]
      >;
    };
    Views: Record<never, never>;
    Functions: {
      reorder_modules: { Args: { p_course_id: string; p_ids: string[] }; Returns: undefined };
      reorder_lessons: { Args: { p_module_id: string; p_ids: string[] }; Returns: undefined };
      close_expired_attempts: { Args: Record<never, never>; Returns: undefined };
      start_quiz_attempt: { Args: { p_quiz_id: string }; Returns: string };
      get_quiz_attempt: { Args: { p_attempt_id: string }; Returns: QuizAttempt | null };
      save_quiz_answer: {
        Args: { p_attempt_id: string; p_position: number; p_choice: number };
        Returns: "saved" | "late" | "closed";
      };
      submit_quiz_attempt: { Args: { p_attempt_id: string }; Returns: undefined };
      claim_tutor_request: { Args: { p_lesson_id: string }; Returns: "ok" | "limit" | "denied" };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
