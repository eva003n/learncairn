<img src="docs/brand/mark.svg" alt="" width="64">

# Learncairn

**Follow those who've been there.** A course marketplace where every course is a clear, step-by-step path built by someone who has already walked it.

Parts 1 and 2 of a three-part capstone (Weeks 4 to 6), built with Next.js, Supabase, Groq and Vercel.

## The problem

Self-taught learners piece together scattered tutorials with no clear order. People who know a subject lack a simple place to lay out that order for others.

## What it does

| Who | Can |
|---|---|
| **Visitor** | Search and filter published courses, and read each syllabus |
| **Learner** | Enroll for free, open lessons and download files. Track progress, bookmark lessons and keep private notes. Take timed quizzes. Ask a tutor about the open lesson, or turn it into flashcards |
| **Instructor** | Create, order, publish and unpublish courses, modules and lessons, with Markdown, video links and files. Write a question bank and set each quiz's time limit, pass mark and attempts |

Payments and reviews aren't included. The full scope is in the [PRD](docs/PRD.md).

![A lesson with the study tutor open](docs/screenshots/part-2/app/lesson-tutor.png)
![A timed quiz question](docs/screenshots/part-2/app/quiz-question.png)
![A passed quiz, with its stone](docs/screenshots/part-2/app/quiz-passed.png)
![My Learning with progress](docs/screenshots/part-2/app/my-learning.png)
![Lesson editor](docs/screenshots/app/lesson-editor.png)
![A locked lesson](docs/screenshots/app/lesson-locked.png)

## How quizzes stay fair

- **Answers stay in the database.** No learner can read the question bank. Questions reach the browser without answers, and the correct ones are sent only after a pass.
- **The database keeps the time.** It sets the deadline at the start, refuses later answers and grades what was saved. The clock on screen is only a display.

## How the tutor stays on topic

- It gets the open lesson and the learner's own chat, and nothing else. It never sees quiz questions or answers, so even a prompt that breaks its rules can't reveal them.
- Each learner can make 4 requests a minute and 25 a day, for chat and flashcards together.
- If Groq is slow or unavailable, the learner gets a message and can try again. Lessons, notes and quizzes still work.

## Database design

Postgres is the security boundary. The app always acts as the signed-in user, so Row Level Security applies whether a request comes from the site or straight to the API. The main decisions:

- **Locked content has its own table.** RLS hides rows, not columns. Lesson titles are public in `lessons`; text and video links stay in `lesson_contents`.
- **A duplicate enrollment is impossible.** The primary key is (`learner_id`, `course_id`).
- **A lesson is visible only if it, its module and its course are all published.**
- **Column grants protect sensitive fields.** Nobody can set a role, an owner or an enrollment count through the API.

The ERD, all the decisions and the policies are in [docs/DATABASE.md](docs/DATABASE.md).

## Run it locally

You need Node.js 20.9 or later, [pnpm](https://pnpm.io/installation), a free [Supabase](https://supabase.com) project and a free [Groq API key](https://console.groq.com/keys).

1. Install the packages: `pnpm install`
2. Set up the database, in one of two ways:
   - **Supabase CLI:** run `pnpm exec supabase login` and `pnpm exec supabase link`, then these in order:

     | Command | Does |
     |---|---|
     | `pnpm db:check` | Lists the migrations that would run. Changes nothing |
     | `pnpm db:migrate` | Runs the new migrations on your linked project |
     | `pnpm db:seed:part-1` | Adds the Part 1 sample data. Run once, on a new database |
     | `pnpm db:seed:part-2` | Adds the sample quizzes. Run once, after Part 1's data |

   - **SQL Editor:** run each file in `supabase/migrations/` in name order, then `supabase/seed.sql` and `supabase/seed_part2.sql`.
   - **Already running Part 1?** Run only the three `20270101…` migrations, then `seed_part2.sql`. With the CLI, skip `db:seed:part-1`.
3. In Supabase, under **Authentication**:
   - Keep **Confirm email** and **Enable phone confirmations** on, even though the app doesn't use phones. With either one off, Supabase tells anyone who asks whether an email has an account.
   - Set up [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp). Without it, Supabase emails only members of your own Supabase organization, so nobody else can confirm an account.
   - Set the **Site URL** to `http://localhost:3000`.
   - Add `http://localhost:3000/auth/confirm` to the **Redirect URLs**, with `?next=*` after it if your project matches query strings.
4. Copy `.env.example` to `.env.local` and fill in the project URL, the publishable key and `GROQ_API_KEY`.
5. Start the app: `pnpm dev`

The seed adds six published courses, two drafts, two quizzes in the SQL course, and invented learners. Seeded accounts have no password, so sign up to try each role.

## Deploy to Vercel

1. Import the repository into Vercel.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `GROQ_API_KEY`. The Groq key is secret, so never give it a `NEXT_PUBLIC_` name. Never add the Supabase secret key; the app doesn't use it.
3. Deploy, then add the Vercel address to the Site URL and Redirect URLs in Supabase.

## Checks

| Command | Checks |
|---|---|
| `pnpm test` | Access rules, quiz grading, tutor prompts, seed data and validation. Needs no Supabase project or Groq key |
| `pnpm typecheck` | Types |
| `pnpm lint` | Code style |
| `pnpm build` | Production build. Needs the two Supabase variables |

Results, and what still has to be checked on the live site, are in [docs/TEST_NOTES.md](docs/TEST_NOTES.md).

## Known limitations

- New accounts need an email service (custom SMTP) before the public can confirm them.
- Someone who calls Supabase directly may still guess whether an account exists, for example from response times.
- Confirmation and password reset links log you in only in the browser that asked for them, unless the Supabase email template is changed to use a token hash. Supabase's built-in email service is also meant only for testing.
- A download link can be shared during the 60 seconds it lasts, and learners can copy what they can see.
- YouTube and Vimeo control who can watch a video. Learncairn hides the link, not the video.
- An upload that fails at the last step can leave an unused file in Storage.
- The browser's Back button doesn't trigger the unsaved-changes warning. Links, reloads and closing the tab do.
- The catalog shows all results on one page.
- Apart from the tutor's limits, there is no rate limiting beyond what Supabase and Vercel provide.
- The tutor is an AI and can be wrong. It reads lesson text only, not videos or files.
- All learners share one free Groq quota. When it runs out, the tutor asks them to try later.
- A quiz can't stop someone looking up answers elsewhere, or sharing questions with others.
- A learner who uses every attempt without passing can't reach 100% unless the instructor allows more.

## Documentation

[Requirements](docs/PRD.md) · [Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md) · [Design](docs/DESIGN.md) · [Branding](docs/BRANDING.md) · [Test notes](docs/TEST_NOTES.md)

## Credits

Fonts: [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque) and [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible), from Google Fonts. All course content and people are invented.
