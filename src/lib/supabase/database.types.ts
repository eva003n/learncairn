// Matches supabase/migrations. After changing a migration, regenerate with:
//   pnpm dlx supabase gen types typescript --project-id <ref> --schema public
export type Role = "learner" | "instructor";
export type Level = "beginner" | "intermediate" | "advanced";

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
    };
    Views: Record<never, never>;
    Functions: {
      reorder_modules: { Args: { p_course_id: string; p_ids: string[] }; Returns: undefined };
      reorder_lessons: { Args: { p_module_id: string; p_ids: string[] }; Returns: undefined };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
