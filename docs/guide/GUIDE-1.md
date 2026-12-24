# Devatrix Capstone — Part 1 Guide
## Multi-Role Course Marketplace & Authoring Studio

> **Scope:** Week 4, Part 1 of the three-week capstone (Weeks 4–6). This guide contains only the project requirements, resources, checks, and submission instructions stated in the brief.

## 1. Project objective

Begin building an **AI-Powered Learning & Course Marketplace Platform** across Weeks 4, 5, and 6, using one shared public GitHub repository.

**Part 1 focuses on:**
- Multi-role authentication and access control.
- Course authoring and management.
- Resource uploads.
- Public course catalog.
- Student enrollment and a personal learning dashboard.

Create original product branding: a product name, tagline, logo/app icon, and UI theme. Do not submit with a generic placeholder identity.

## 2. Required technology and services

| Area | Required/approved technology |
|---|---|
| Authentication | Supabase Auth |
| Database | Supabase Postgres |
| Database access control | Supabase Row Level Security (RLS) |
| File/media storage | Supabase Storage |
| Schema and input validation | Zod |
| Application framework / hosting | Next.js deployed on Vercel |

Use the Supabase free tier. The brief requires free tools, CPU runtimes, and public or synthetic data only. Do not enable paid billing or expose secrets.

## 3. Functional requirements

### 3.1 Roles and authentication
Implement two roles:
- **Instructor**
- **Learner**

Use Supabase Auth and RLS to enforce role-based access and data ownership.

### 3.2 Instructor course authoring studio
Instructors must be able to:
- Create courses.
- Edit their courses.
- Reorder modules and lessons.
- Publish and unpublish courses, modules, and lessons.
- Add lesson content using Markdown.
- Add video links.
- Upload resource files to Supabase Storage.

Instructors must manage **only their own courses**. Cross-instructor edits must be rejected.

### 3.3 Public course catalog
Build a catalog that supports:
- Search by query.
- Filtering by category.
- Filtering by level.

Each course listing must display:
- Syllabus.
- Instructor information.
- Enrollment count.

Do not expose locked lesson content to visitors who are not enrolled.

### 3.4 Enrollment and learner dashboard
Implement:
- Student course enrollment.
- Idempotent enrollment, preventing duplicate enrollments.
- Protection against self-enrollment abuse on draft courses.
- A personal **My Learning** dashboard listing active courses.

### 3.5 Lesson access
Unenrolled users must not be able to retrieve full lesson payloads by accessing a direct URL or API endpoint. Hiding lesson content in the interface alone does not satisfy this requirement.

## 4. Database design and pre-flight work

Before implementation, design an entity relationship diagram (ERD) using these entities:

- Instructors
- Courses
- Modules
- Lessons
- Enrollments

Document the database design decisions in `docs/DATABASE.md`.

**Pre-flight security check:** Verify that RLS blocks an unauthenticated read of unpublished draft courses.

## 5. Security and verification requirements

Run and document the following Part 1 checks:

| Check | Expected result |
|---|---|
| Cross-instructor edit | An instructor cannot edit another instructor's course. |
| Unenrolled lesson access | An unenrolled user cannot retrieve the full lesson payload, including through a direct URL or API. |
| Draft visibility | Unpublished draft courses are not readable by unauthenticated users. |
| Enrollment duplication | Repeated enrollment attempts do not create duplicate enrollments. |
| Draft self-enrollment | Self-enrollment abuse on draft courses is blocked. |

Include the test verification notes in the repository.

## 6. Learning resources — official documentation

Use the documentation links provided in the brief:

| Resource | Relevant project area | Link |
|---|---|---|
| Supabase Row Level Security | Instructor ownership, learner enrollment access, and database access policies | [Supabase RLS Guide](https://supabase.com/docs/guides/database/postgres/row-level-security) |
| Supabase + Next.js quickstart | Supabase setup with a Next.js application | [Supabase Next.js Quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs) |
| Zod | Course payload and multipart input validation | [Zod Documentation](https://zod.dev/) |
| Vercel Next.js deployment | Deploying the application and safely configuring environment variables | [Vercel Next.js Documentation](https://vercel.com/docs/frameworks/full-stack/nextjs) |

## 7. GitHub repository requirements

Create **one dedicated public GitHub repository** under your original product name. Keep using this same repository for Weeks 4–6; do not create a separate repository for each capstone part.

Use clear weekly commits or tags:
- `part-1`
- `part-2`
- `final`

The repository must include:

| File/folder | What it must contain |
|---|---|
| `src/` or `notebooks/` | Runnable application source code, scripts, or modular notebooks for the task. |
| `README.md` | Problem summary, project scope, database design decisions, setup/run steps, sample outputs or screenshots, and known limitations. |
| Dependencies file | Reproducible environment/dependency list, such as `package.json`, plus test results where applicable. |
| SQL migrations | Database schema migrations. |
| `.env.example` | Placeholder environment keys only. |
| `.gitignore` | Rules that prevent local environment files and private records from being committed. |

**Repository rules:**
- The repository must be public. Private repositories fail validation.
- Never commit `.env` files, real API keys, secrets, or private records.
- Submit your own implementation. Copied tutorials are disallowed; credit external datasets and references.

## 8. Deployment and submission

Deploy the Part 1 preview to **Vercel**. Every capstone part must ship live on Vercel.

Submit through the [Devatrix portal](https://portal.devatrix.site/):

1. Public GitHub repository URL.
2. Live Vercel preview URL.
3. SQL migrations.
4. `.env.example`.
5. Part 1 test verification notes.

**Weekly acceptance criteria:**
- Instructors can manage only their own courses.
- Unenrolled users cannot access full lesson payloads through direct URLs or APIs.
- The Part 1 application runs cleanly on the live Vercel preview URL.

## 9. Schedule and program constraints

- **Sprint:** Week 4 of 6; Capstone Part 1 of 3.
- **Weekly commitment:** 6–8 hours, flexible.
- **Deadline:** Sunday, 11:59 PM PKT.
- **Grace cutoff:** Monday, 11:59 PM PKT.
- **Submission portal:** [portal.devatrix.site](https://portal.devatrix.site/)

The same public repository continues into Week 5 (Part 2) and Week 6 (Part 3).
