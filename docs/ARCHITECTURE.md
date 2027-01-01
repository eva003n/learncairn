# Learncairn: Architecture

**Status:** Part 1, 2026-12-22. Part 2, 2027-01-01.

Related: [PRD](PRD.md) · [Database](DATABASE.md) · [Design](DESIGN.md)

## 1. Overview

One Next.js application on Vercel, backed by one Supabase project. There is no separate API server.

```mermaid
flowchart LR
    B["Browser"]
    subgraph V["Vercel: Next.js"]
        P["proxy.ts: refresh session"]
        R["Server Components: read"]
        A["Server Actions: validate and write"]
        T["Route handlers: tutor and flashcards"]
    end
    subgraph S["Supabase"]
        AU["Auth"]
        DB[("Postgres with RLS")]
        ST["Private Storage"]
    end
    G["Groq API"]
    B --> P
    P --> R
    P --> A
    P --> T
    P --> AU
    R --> DB
    A --> DB
    A --> ST
    T --> DB
    T --> G
    B -- "signed upload or download" --> ST
```

**The main principle:** the app always talks to Supabase as the signed-in user, never as an administrator. Postgres then applies the access rules to every request, whether it comes from the app or from someone calling the API directly.

## 2. Technology

| Area | Choice | Reason |
|---|---|---|
| Framework | Next.js 16 (App Router), TypeScript | Required by the guide; TypeScript catches mistakes early |
| Styling | Tailwind CSS 4 | Works with the brand's CSS tokens |
| Auth, database, files | Supabase, using `@supabase/ssr` | Required |
| Validation | Zod | Required |
| Markdown | `react-markdown` with `remark-gfm` | Doesn't render raw HTML by default, which blocks script injection. `remark-gfm` adds tables |
| AI tutor | Groq, model `openai/gpt-oss-20b`, called with `fetch` | Free, fast, and supports streaming. One file, `groq.ts`, would change to switch provider |
| Tests | Vitest and PGlite | Runs the real migrations in an in-memory Postgres, with no project needed |
| Hosting | Vercel | Required |

## 3. Routes

| Route | Page | Who |
|---|---|---|
| `/` | Home | Everyone |
| `/courses` | Catalog; uses `?q=`, `?category=`, `?level=` | Everyone |
| `/courses/[slug]` | Course page | Everyone; drafts for the owner only |
| `/courses/[slug]/lessons/[lessonId]` | Lesson, or its locked state | Everyone; content when enrolled or owner |
| `/courses/[slug]/quizzes/[quizId]` | Quiz rules, attempts and start | Enrolled learners; preview for the owner |
| `/courses/[slug]/quizzes/[quizId]/attempts/[attemptId]` | Take the quiz, then its result | The learner who started it |
| `/my-learning` | Enrolled courses, progress and bookmarks | Learners |
| `/studio` | Instructor's courses | Instructors |
| `/studio/courses/new` | New course | Instructors |
| `/studio/courses/[id]` | Edit course, modules and order | Owner |
| `/studio/lessons/[id]` | Edit lesson and resources | Owner |
| `/studio/quizzes/[id]` | Quiz settings and question bank | Owner |
| `/studio/quizzes/[id]/questions/new`, `/studio/questions/[id]` | Write a question | Owner |
| `/studio/profile` | Headline and bio | Instructors |
| `/login`, `/signup` | Account pages | Signed-out users |
| `/forgot-password`, `/reset-password` | Password reset | Everyone |
| `/auth/confirm` | Where links in emails arrive | Everyone |
| `/api/tutor`, `/api/flashcards` | Tutor requests (POST) | Enrolled learners |
| `/resources/[id]` | Redirects to a 60-second download link | Enrolled learners and the owner |

If a draft or someone else's studio page is requested, return "not found". Don't reveal that it exists.

## 4. Code layout

```text
src/
  app/(site)/          Pages with the site header and footer
  app/(classroom)/     Lessons and quizzes, with a slim bar instead
  app/api/             Tutor and flashcards
  components/          Shared interface components
  features/
    auth/              Each feature holds its own:
    catalog/             queries.ts   reads
    studio/              actions.ts   writes (Server Actions)
    enrollment/          schemas.ts   Zod schemas
    lessons/
    classroom/         Lesson layout, notes
    progress/          Completion, bookmarks, stones
    quizzes/           Taking, grading display, authoring
    tutor/             Prompt, Groq client, chat, flashcards
  lib/supabase/        server.ts, client.ts, proxy.ts, generated types
  proxy.ts             Session refresh
supabase/
  migrations/          SQL migrations
  seed.sql             Synthetic data
  seed_part2.sql       Quizzes for the SQL course
tests/access/          Access-rule tests
```

## 5. Access control

| Layer | Job | If it fails |
|---|---|---|
| `proxy.ts` | Refreshes the login session and redirects signed-out users | The next layers still block access |
| Pages and Server Actions | Check the user with `getClaims()` and give clear messages | The database still blocks access |
| **Postgres grants and RLS** | **Decides what can be read or changed** | This is the boundary, so it gets the most testing |

- Never use `getSession()` alone to decide who the user is on the server; use `getClaims()`, which verifies the token.
- Every Server Action checks the user itself. Next.js warns against relying on the proxy alone for this.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is designed to be public. RLS is what makes that safe.
- The Supabase secret key bypasses RLS. Nothing here uses it, so never add it to Vercel.

## 6. Key flows

### Opening a lesson

1. Load the lesson title and course from `lessons`. No row means "not found".
2. If signed in, load `lesson_contents`. RLS returns a row only to the owner or an enrolled learner.
3. With a row, show the lesson. Without one, show the locked state.

Content is never sent to the browser and then hidden. The locked page doesn't have it.

### Enrolling

1. The Server Action checks the user and validates the course ID.
2. It inserts the enrollment, ignoring duplicates. RLS rejects drafts and non-learners.
3. A trigger updates the count, and the learner goes to the course, or to the lesson they enrolled from.

### Uploading a resource

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Server Action
    participant S as Supabase
    B->>N: File name, type and size
    N->>N: Validate with Zod
    N->>S: Request signed upload URL as the user
    S-->>N: URL, only if they own the lesson
    N-->>B: Signed URL
    B->>S: Upload file directly
    B->>N: Upload finished
    N->>S: Confirm file exists, save its details
```

Files skip Vercel because its functions accept only 4.5 MB per request by default. The bucket enforces the 10 MB limit and allowed types, since browser-supplied details can't be trusted. The server creates the storage path from the lesson ID and a random ID, never from the file name. The file type is set from the extension, because Windows browsers report ZIP and CSV files under other types.

If the last step fails, an unused file stays in Storage. The app shows an error and lets the user retry; automatic cleanup is out of scope.

### Downloading a resource

The server requests a signed link that expires after 60 seconds. Supabase creates it only if RLS lets this user read the file.

### Taking a quiz

1. **Start** calls `start_quiz_attempt`. The database draws the questions, sets the deadline and returns the attempt, or the one still open.
2. The page reads `get_quiz_attempt`, which leaves out the answers until the attempt is submitted.
3. Each choice calls `save_quiz_answer`. If the connection drops, the browser keeps the answer and tries again every 3 seconds.
4. **Submit**, or the deadline, grades the saved answers in the database. An abandoned attempt is graded the next time it's read.

### Asking the tutor

1. `/api/tutor` calls `claim_tutor_request`, which checks access to the lesson and the learner's limits.
2. The server builds the prompt from the lesson, the last 6 chat messages and the question. In a long lesson it picks the sections that share most words with the question.
3. Groq's answer is passed to the browser as it arrives, one JSON event per line. The server stops waiting after 15 seconds without a first word, 10 seconds between words, or 45 seconds in all.
4. The question and answer are saved together. A failed question isn't saved.

Flashcards use the same checks, but arrive as one set because Groq can't stream structured output.

## 7. Application rules

- **Validation:** Zod schemas run in every Server Action. The browser may reuse them for faster feedback.
- **Video links:** accept only `https` YouTube and Vimeo addresses, extract the video ID, and build the embed address ourselves.
- **Errors:** actions return a field error, a "not found", or a general message. Log database errors on the server; don't show them to users.
- **Blocked updates:** RLS makes a forbidden update affect zero rows without an error. Always request the updated row and treat none as "not found".
- **Account privacy:** Sign up, log in and password reset give the same answer whether or not an email has an account (`src/features/auth/auth-errors.ts`). This relies on **Confirm email** and **Enable phone confirmations** both being on in Supabase.
- **Own drafts:** RLS lets instructors read their drafts, so public pages also filter on `is_published`. Otherwise an owner would see drafts in the catalog and in lesson counts.
- **Caching:** render pages that depend on the user on every request. Don't put user-specific data in a shared cache. The catalog is also uncached in Part 1, to keep publishing immediate.

## 8. Testing

| Level | What | Where |
|---|---|---|
| Access tests | Every row of the PRD's acceptance table, as visitor, two learners and two instructors | `tests/access`: Vitest runs the real migrations in PGlite, with stand-ins for Supabase's `auth` and `storage` schemas |
| Validation tests | Zod schemas, video link parsing | Vitest |
| Manual check | Signup to published course; catalog to open lesson | Live Vercel URL |
| Accessibility | The tests in [DESIGN.md](DESIGN.md#7-accessibility) | Live Vercel URL |

The access tests check the SQL, not a Supabase project. After deploying, repeat the five security checks from the guide on the live version, and record all results in `docs/TEST_NOTES.md`.

## 9. Environments and deployment

| Variable | Where | Public? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `.env.local`, Vercel | Yes |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `.env.local`, Vercel | Yes |
| `GROQ_API_KEY` | `.env.local`, Vercel | **No.** Only the server reads it |
| `GROQ_MODEL` (optional) | `.env.local`, Vercel | No |

1. Create the Supabase project and apply the migrations.
2. Import the GitHub repository into Vercel and add the variables above.
3. Set the Vercel address as the Site URL in Supabase Auth.
4. Push to deploy. Tag the submitted versions `part-1` and `part-2`.

`.env.example` lists these names with placeholder values. `.gitignore` must cover `.env*` except `.env.example`, and should cover `.history/`, which holds local copies of edited files.

## 10. Known limitations

- A signed link can be shared during its 60 seconds.
- An enrolled learner can always copy content they can see.
- YouTube and Vimeo control who can watch a video. Learncairn hides the link, not the video itself.
- Email confirmation needs custom SMTP. Supabase's built-in service emails only the project's own team.
- Response times, and direct calls to Supabase, may still hint at whether an email has an account.
- Apart from the tutor's limits, there is no rate limiting beyond what Supabase and Vercel provide.
- The tutor can be talked out of its rules, as any AI can. That is why it is never given anything secret.
- All learners share one Groq quota.

## 11. Sources

- [Next.js: Proxy](https://nextjs.org/docs/app/api-reference/file-conventions/proxy)
- [Vercel: Function limits](https://vercel.com/docs/functions/limitations)
- [Groq: Text generation](https://console.groq.com/docs/text-chat)
- [Groq: Rate limits](https://console.groq.com/docs/rate-limits)
- [Supabase: Next.js tutorial](https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs)
- [Supabase: Securing your API](https://supabase.com/docs/guides/api/securing-your-api)
- [Supabase: Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
