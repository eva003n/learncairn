<img src="docs/brand/mark.svg" alt="" width="64">

# Learncairn

**Follow those who've been there.** A course marketplace where every course is a clear, step-by-step path built by someone who has already walked it.

Part 1 of a three-part capstone (Weeks 4 to 6), built with Next.js, Supabase and Vercel.

## The problem

Self-taught learners piece together scattered tutorials with no clear order. People who know a subject lack a simple place to lay out that order for others.

## What Part 1 does

| Who | Can |
|---|---|
| **Visitor** | Search and filter published courses, and read each syllabus |
| **Learner** | Enroll for free, open lessons, download files, and return through My Learning |
| **Instructor** | Create, order, publish and unpublish courses, modules and lessons, with Markdown, video links and files |

Payments, progress tracking, reviews and AI features aren't in Part 1. The full scope is in the [PRD](docs/PRD.md).

![Course page](docs/screenshots/app/course.png)
![Lesson editor](docs/screenshots/app/lesson-editor.png)
![A locked lesson](docs/screenshots/app/lesson-locked.png)

## Database design

Postgres is the security boundary. The app always acts as the signed-in user, so Row Level Security applies whether a request comes from the site or straight to the API. The main decisions:

- **Locked content has its own table.** RLS hides rows, not columns. Lesson titles are public in `lessons`; text and video links stay in `lesson_contents`.
- **A duplicate enrollment is impossible.** The primary key is (`learner_id`, `course_id`).
- **A lesson is visible only if it, its module and its course are all published.**
- **Column grants protect sensitive fields.** Nobody can set a role, an owner or an enrollment count through the API.

The ERD, all ten decisions and the policies are in [docs/DATABASE.md](docs/DATABASE.md).

## Run it locally

You need Node.js 20.9 or later, [pnpm](https://pnpm.io/installation) and a free [Supabase](https://supabase.com) project.

1. Install the packages: `pnpm install`
2. Set up the database, in one of two ways:
   - **Supabase CLI:** run `pnpm dlx supabase init` (keep the existing files), `pnpm dlx supabase link`, then `pnpm dlx supabase db push --include-seed`.
   - **SQL Editor:** run each file in `supabase/migrations/` in name order, then `supabase/seed.sql`.
3. In Supabase, under **Authentication**:
   - Keep **Confirm email** and **Enable phone confirmations** on, even though the app doesn't use phones. With either one off, Supabase tells anyone who asks whether an email has an account.
   - Set up [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp). Without it, Supabase emails only members of your own Supabase organization, so nobody else can confirm an account.
   - Set the **Site URL** to `http://localhost:3000`.
   - Add `http://localhost:3000/auth/confirm` to the **Redirect URLs**, with `?next=*` after it if your project matches query strings.
4. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.
5. Start the app: `pnpm dev`

The seed adds six published courses, two drafts and invented learners. Seeded accounts have no password, so sign up to try each role.

## Deploy to Vercel

1. Import the repository into Vercel.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Never add the Supabase secret key; the app doesn't use it.
3. Deploy, then add the Vercel address to the Site URL and Redirect URLs in Supabase.

## Checks

| Command | Checks |
|---|---|
| `pnpm test` | Access rules, seed data and validation. Needs no Supabase project |
| `pnpm typecheck` | Types |
| `pnpm lint` | Code style |
| `pnpm build` | Production build. Needs the two environment variables |

Results, and what still has to be checked on the live site, are in [docs/TEST_NOTES.md](docs/TEST_NOTES.md).

## Known limitations

- New accounts need an email service (custom SMTP) before the public can confirm them.
- Someone who calls Supabase directly may still guess whether an account exists, for example from response times.
- Confirmation and password reset links log you in only in the browser that asked for them, unless the Supabase email template is changed to use a token hash. Supabase's built-in email service is also meant only for testing.
- A download link can be shared during the 60 seconds it lasts, and learners can copy what they can see.]
- YouTube and Vimeo control who can watch a video. Learncairn hides the link, not the video.
- An upload that fails at the last step can leave an unused file in Storage.
- The browser's Back button doesn't trigger the unsaved-changes warning. Links, reloads and closing the tab do.
- The catalog shows all results on one page.
- There is no rate limiting beyond what Supabase and Vercel provide.

## Documentation

[Requirements](docs/PRD.md) · [Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md) · [Design](docs/DESIGN.md) · [Branding](docs/BRANDING.md) · [Test notes](docs/TEST_NOTES.md)

## Credits

Fonts: [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque) and [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible), from Google Fonts. All course content and people are invented.
