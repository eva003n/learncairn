# Learncairn: Database Design

**Status:** Sections 1 to 6 cover Part 1 (2026-12-22). Section 7 covers Part 2 (2027-01-01).
 Related: [PRD](PRD.md), [Architecture](ARCHITECTURE.md).

The database is Supabase Postgres. It is the security boundary: every rule about who can see or change data is enforced here, so it holds even if someone skips the website and calls the API directly.

## 1. Entity relationship diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "has"
    PROFILES ||--o| INSTRUCTORS : "may be"
    INSTRUCTORS ||--o{ COURSES : "owns"
    CATEGORIES ||--o{ COURSES : "groups"
    COURSES ||--o{ MODULES : "contains"
    MODULES ||--o{ LESSONS : "contains"
    LESSONS ||--|| LESSON_CONTENTS : "has locked"
    LESSONS ||--o{ LESSON_RESOURCES : "has"
    PROFILES ||--o{ ENROLLMENTS : "makes"
    COURSES ||--o{ ENROLLMENTS : "receives"

    PROFILES {
        uuid id PK
        text role
        text display_name
    }
    INSTRUCTORS {
        uuid id PK
        text headline
        text bio
    }
    CATEGORIES {
        text slug PK
        text name
    }
    COURSES {
        uuid id PK
        uuid instructor_id FK
        text category_slug FK
        text slug UK
        text title
        text level
        boolean is_published
        int enrollment_count
    }
    MODULES {
        uuid id PK
        uuid course_id FK
        text title
        int position
        boolean is_published
    }
    LESSONS {
        uuid id PK
        uuid module_id FK
        text title
        int position
        boolean is_published
    }
    LESSON_CONTENTS {
        uuid lesson_id PK
        text body_markdown
        text video_url
    }
    LESSON_RESOURCES {
        uuid id PK
        uuid lesson_id FK
        text storage_path UK
        text file_name
        int size_bytes
    }
    ENROLLMENTS {
        uuid learner_id PK
        uuid course_id PK
        timestamptz enrolled_at
    }
```

The brief names five entities: Instructors, Courses, Modules, Lessons and Enrollments. The others support them.

## 2. Design decisions

| # | Decision | Why |
|---|---|---|
| D1 | Lesson content lives in `lesson_contents`, separate from `lessons` | RLS hides whole rows, not columns. The public syllabus needs lesson titles, but the content must stay locked. |
| D2 | `courses.instructor_id` points to `instructors`, not `profiles` | A learner can't own a course, because they have no `instructors` row. |
| D3 | The primary key of `enrollments` is (`learner_id`, `course_id`) | A duplicate enrollment is impossible, even with two simultaneous clicks. |
| D4 | A trigger maintains `courses.enrollment_count` | The catalog can show the count without exposing who enrolled. |
| D5 | Role is chosen at signup and can't be changed through the API | Prevents a learner promoting themselves later. Anyone may still sign up as an instructor, as in an open marketplace. |
| D6 | A lesson is public only if the lesson, its module **and** its course are published | Unpublishing a course hides everything inside it in one step. |
| D7 | Column-level grants limit what each API call can write | Users can't set `enrollment_count`, `role` or `instructor_id`, even on their own rows. |
| D8 | Courses with enrollments can't be deleted; only drafts can be deleted | Learners don't lose their enrollment records. |
| D9 | Reordering is one database function per list | The whole new order is saved, or none of it is. |
| D10 | Ownership helpers are `security definer` functions in a `private` schema | Policies can check parent tables without recursive RLS, and the helpers aren't reachable through the API. |

## 3. Who can do what

"Visible" means published at every level (D6).

| Data | Visitor | Learner | Enrolled learner | Owning instructor | Other instructor |
|---|---|---|---|---|---|
| Published course, syllabus titles | Read | Read | Read | Read, edit | Read |
| Draft course, module or lesson | None | None | None | Read, edit | None |
| Lesson content and resources | None | None | Read if visible | Read, edit | None |
| Resource files in Storage | None | None | Read if visible | Read, upload, delete | None |
| Enrollments | None | Create and read own | Read own | Count only | None |
| Instructor name, headline, bio | Read | Read | Read | Read, edit own | Read |
| Learner profile | None | Read, edit own name | Read, edit own name | None | None |

## 4. What each migration does, and why

The SQL lives in [`supabase/migrations/`](../supabase/migrations/), which is the source of truth. There is one file per section below. Run them in name order on a **new** Supabase project, because each one builds on those before it.

### 4.1 Tables

[`20261222000001_tables.sql`](../supabase/migrations/20261222000001_tables.sql) creates the nine tables, their limits and indexes, and adds the five categories.

| Table | Holds | Why it's designed this way |
|---|---|---|
| `profiles` | Role and display name | Supabase owns the login table, `auth.users`. Learncairn's own details go here, with the same ID. |
| `instructors` | Headline and bio | Only instructors have a row, so only they can own courses (D2). |
| `categories` | The five subjects | Every course uses the same names, so the catalog filter is reliable. |
| `courses` | Title, summary, level, published state and enrollment count | The `slug` gives each course a readable link. New courses start as drafts and belong to whoever creates them. |
| `modules`, `lessons` | Titles, order and published state | These make up the public syllabus. No two items in a list can share a position. |
| `lesson_contents` | Lesson text and video link | Kept apart from `lessons` so that it stays locked while titles are public (D1). |
| `lesson_resources` | File names, types, sizes and storage paths | The files are in Storage. Each path must start with its lesson's ID, which is how file access is checked (4.7). |
| `enrollments` | Who enrolled in which course, and when | One row per learner and course, so duplicates are impossible (D3). |

**Limits are set here as well as in the forms.** Text lengths, levels, file sizes and `https://` video links are checked by the database, because a direct API call skips the forms.

**What happens on deletion:**

- Deleting a course deletes its modules, lessons, content and file records. It's blocked if anyone has enrolled (D8).
- Deleting a learner's account deletes their enrollments.
- An instructor who still has courses can't be deleted, so no course is left without an owner.

**Indexes** speed up the lookups the app makes most: searching titles and summaries, filtering the catalog, listing an instructor's courses, listing a lesson's files, and finding a course's enrollments.

### 4.2 Triggers

[`20261222000002_triggers.sql`](../supabase/migrations/20261222000002_triggers.sql) handles steps that must always happen, however the data was changed.

| When | What happens | Why |
|---|---|---|
| Someone signs up | Creates their profile, and an `instructors` row if they chose to teach | Every account has a role from the start. Signup data can be tampered with, so anything other than exactly `instructor` becomes a learner. |
| A module or lesson is added | Puts it at the end of its list | The app doesn't have to work out the next position. |
| A lesson is added | Creates its empty content row | The lesson editor only ever has to update content, never create it. |
| An enrollment is added or removed | Adjusts the course's enrollment count | The catalog can show the count without revealing who enrolled (D4). |
| A course's details or published state change | Updates `updated_at` | New enrollments are left out, because they aren't edits to the course. |

### 4.3 Access helpers

[`20261222000003_access_helpers.sql`](../supabase/migrations/20261222000003_access_helpers.sql) defines the questions that the policies in 4.6 and 4.7 ask, so each rule is written once.

| Helper | Question it answers |
|---|---|
| `is_learner` | Is this user a learner? |
| `owns_course`, `owns_module`, `owns_lesson` | Does this user own the course this belongs to? |
| `course_is_published`, `module_is_visible` | Can the public see it? A module also needs its course to be published (D6). |
| `can_read_lesson` | Can this user open the lesson? They must own it, or be enrolled with the lesson, module and course all published. |
| `lesson_id_from_path` | Which lesson does this file belong to? An invalid path matches no lesson, so it gives no access. |

**`can_read_lesson` is the most important rule in the project.** It protects lesson text, video links, file records and the files themselves.

The helpers run with elevated rights so they can check parent tables without policies calling each other in a loop. They're in the `private` schema, so the API can't call them directly (D10).

Policies on `modules` and `lessons` pass the **parent** ID to these helpers. Looking up the row's own ID would fail while a row is being created, because the helper can't see the new row yet.

### 4.4 Reordering

[`20261222000004_reordering.sql`](../supabase/migrations/20261222000004_reordering.sql) adds `reorder_modules` and `reorder_lessons`, which the Up and Down buttons in the course editor use.

- **The whole order is saved at once (D9).** Saving one row at a time could fail halfway and leave a jumbled list.
- **The list must contain every item exactly once.** This stops an out-of-date page from saving an incomplete order.
- **Items can swap places.** Position clashes are checked after the whole update, not after each row.
- **RLS still applies.** The functions run with the caller's own permissions, so instructors can reorder only their own courses.

### 4.5 Grants

[`20261222000005_grants.sql`](../supabase/migrations/20261222000005_grants.sql) decides which operations and columns are possible at all. Policies then decide which rows. A request must pass both.

The file first removes the broad access Supabase may give by default, then adds back only what the app needs:

| Who | Can use |
|---|---|
| **Everyone** | Read profiles, instructors, categories, courses, modules and lessons, limited by the policies |
| **Signed-in users** | Also read lesson content, file records and enrollments, and make the changes their role needs |

Some things are left out on purpose (D7):

- **`role`, `instructor_id` and `enrollment_count` can't be written.** Users can't promote themselves, give a course to someone else or inflate its count.
- **A course's `slug` can't change after creation**, so shared links keep working.
- **Enrollments can't be edited or deleted**, because Part 1 has no way to leave a course.

### 4.6 Row Level Security policies

[`20261222000006_rls_policies.sql`](../supabase/migrations/20261222000006_rls_policies.sql) turns on RLS for every table and applies the access table in [section 3](#3-who-can-do-what). With RLS on, a row is hidden unless a policy allows it.

| Data | Rule | Why |
|---|---|---|
| Profiles | You can read instructors' profiles and your own, and edit only your own | Course pages show who teaches. Learners stay private. |
| Instructor details, categories | Anyone can read them. Instructors edit only their own details | They appear on public pages. |
| Courses, modules, lessons | Anyone can read what's published. Owners can also read and change their own drafts | The syllabus is public, but unfinished work isn't. |
| Deleting a course | Only the owner, and only while it's a draft | A published course can't disappear in one step (D8). |
| Lesson content and file records | Reading needs `can_read_lesson`. Only the owner can make changes | This is what enrolling unlocks. |
| Enrollments | Learners enroll only themselves, only in published courses, and see only their own | Nobody can enroll someone else or get into a draft. Instructors see only the count. |

### 4.7 File storage

[`20261222000007_file_storage.sql`](../supabase/migrations/20261222000007_file_storage.sql) creates a private bucket for lesson files and the policies that protect it.

- **The bucket is private**, so a file has no permanent public link. The app creates download links that last 60 seconds.
- **Files are limited to 10 MB** and to PDF, ZIP, TXT, CSV, PNG and JPEG. The bucket enforces this because files upload straight from the browser to Storage.
- **Files follow their lesson's rules.** Anyone who can read the lesson can download its files. Only the course owner can upload or delete them.

## 5. Behaviour to know when building

- **Enrolling twice:** insert with "on conflict do nothing" (`upsert` with `ignoreDuplicates: true`). The second attempt succeeds and changes nothing.
- **A blocked update isn't an error.** Postgres reports zero rows changed when RLS filters the row out. Ask for the updated row back and treat "no row" as not found.
- **Visitors get an error, not an empty list**, from `lesson_contents`, `lesson_resources` and `enrollments`, because they have no grant. Check for a signed-in user before querying.
- **Deleting a lesson, module or course doesn't delete its files.** Remove the files through the Storage API first.
- **Two inserts at the same moment** can pick the same position. The unique rule rejects one; retry it.
- **Search matches whole words** and their variants ("design" finds "designing"), not partial words.

## 6. Verification

The original design SQL was run in PGlite, an in-memory Postgres, with minimal stand-ins for Supabase's `auth` and `storage` schemas. Result on 2026-12-22: **94 checks passed, 0 failed**, including all five Part 1 security checks from the brief.

This checks the SQL and the access rules. It does **not** replace testing on the real Supabase project, which the brief requires. The repository repeats these checks with `pnpm test`; results are in [TEST_NOTES.md](TEST_NOTES.md). See the test plan in [ARCHITECTURE.md](ARCHITECTURE.md#8-testing).

## 7. Part 2: progress, quizzes and tutor

```mermaid
erDiagram
    PROFILES ||--o{ LESSON_PROGRESS : "completes"
    PROFILES ||--o{ LESSON_BOOKMARKS : "saves"
    PROFILES ||--o{ LESSON_NOTES : "writes"
    LESSONS ||--o{ LESSON_PROGRESS : ""
    LESSONS ||--o{ LESSON_BOOKMARKS : ""
    LESSONS ||--o{ LESSON_NOTES : ""
    MODULES ||--o| QUIZZES : "ends with"
    QUIZZES ||--o{ QUIZ_QUESTIONS : "bank"
    QUIZZES ||--o{ QUIZ_ATTEMPTS : ""
    PROFILES ||--o{ QUIZ_ATTEMPTS : "takes"
    QUIZ_ATTEMPTS ||--o{ QUIZ_ATTEMPT_QUESTIONS : "drawn questions"
    LESSONS ||--o{ TUTOR_MESSAGES : ""
    LESSONS ||--o{ FLASHCARD_SETS : ""
    PROFILES ||--o{ TUTOR_REQUESTS : "counts"
```

Chat messages and flashcards also belong to one learner each.

### 7.1 Tables

[`20270101000001_classroom_tables.sql`](../supabase/migrations/20270101000001_classroom_tables.sql)

| Decision | Why |
|---|---|
| Progress, bookmarks, notes and flashcards have one row per learner and lesson | Two clicks can't create a duplicate. |
| Percentages aren't stored | They are worked out from what is published now, so they stay right when a course changes. |
| A quiz belongs to a module, with at most one each | It is always the module's last step. |
| An attempt copies its questions, deadline and pass mark | Editing a quiz can't change an attempt that has started, or a past score. |
| `tutor_requests` is separate from the chat | Clearing the chat doesn't reset the limit. |

### 7.2 Quiz engine

[`20270101000002_quiz_engine.sql`](../supabase/migrations/20270101000002_quiz_engine.sql)

| Function | What it does |
|---|---|
| `start_quiz_attempt` | Checks enrollment, publication, earlier passes and the limit. Draws and shuffles the questions. Returns the open attempt if there is one |
| `get_quiz_attempt` | Returns the learner's own attempt. Adds right or wrong after submission, and answers only after a pass |
| `save_quiz_answer` | Saves one choice. Returns `saved`, `late` or `closed` |
| `submit_quiz_attempt` | Grades the saved answers. Calling it again changes nothing |
| `close_expired_attempts` | Grades the learner's attempts that ran out while they were away |
| `claim_tutor_request` | Checks lesson access and allows 4 tutor requests a minute and 25 a day |

- These are `security definer` functions, because learners can't read the answers themselves. Each one checks the caller first.
- **The pass check uses the exact fraction.** The score shown is rounded down, so a fail is never displayed as the pass mark.
- **Time comes from the database** and row locks stop two requests racing past the deadline or the attempt limit.
- A trigger stops a published quiz having fewer questions than one attempt needs.

### 7.3 Access

[`20270101000003_classroom_access.sql`](../supabase/migrations/20270101000003_classroom_access.sql)

| Data | Visitor | Enrolled learner | Owning instructor | Other instructor |
|---|---|---|---|---|
| Progress, bookmarks, notes, chat, flashcards | None | Own only | None | None |
| Quiz settings | Read if visible | Read if visible | Read, edit | Read if visible |
| Question bank | None | None | Read, edit | None |
| Attempts and scores | None | Read own | None | None |
| Drawn questions | None | Only through `get_quiz_attempt` | None | None |
| Tutor request log | None | None | None | None |

Nobody can write a score, a deadline or an attempt through the API: there is no grant for it. Writing progress, notes or chat needs access to the lesson at that moment.
