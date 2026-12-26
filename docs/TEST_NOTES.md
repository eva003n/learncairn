# Learncairn: Part 1 Test Notes

**Local checks:** passed on 2026-12-22. **Live checks:** not run yet, because the Supabase project and Vercel deployment don't exist yet.

## 1. The five security checks

| Check | Local result | How it was tested | Live result |
|---|---|---|---|
| **Cross-instructor edit** | Pass: zero rows changed, or rejected | Another instructor tried to update, delete, add to and reorder a course, its modules, lessons, content, resources and files. Their studio links return 404 | Not run |
| **Unenrolled lesson access** | Pass: no text, video link or file name returned | Lesson address opened as a visitor and as an unenrolled learner, with the page source searched. Then the API was queried directly, including through nested queries | Not run |
| **Draft visibility** | Pass: no rows | Draft course, modules and lessons read as visitor, learner and other instructor | Not run |
| **Enrollment duplication** | Pass: one enrollment, count up by one | Repeated enrollment, then 12 requests at the same moment | Not run |
| **Draft self-enrollment** | Pass: rejected by RLS | Direct API insert by a learner and by the course owner | Not run |

Two more rows from the PRD's acceptance table also pass locally: a learner can't change their role, and unpublishing a course removes it from My Learning and locks its lessons.

## 2. What ran

### In the repository: `pnpm test`

80 tests pass. The access tests run the real migrations in PGlite, an in-memory Postgres, with small stand-ins for Supabase's `auth` and `storage` schemas. The others cover validation, video links, return paths and the seed data. The type check, lint and production build also pass.

### In a browser, against a temporary local stack

The production build ran in Chrome against real Postgres and PostgREST, the API server Supabase uses. **Supabase Auth and Storage were simple stand-ins written for the test**, and that stack isn't in the repository.

- **Main paths:** signup to published course; catalog to open lesson; upload, download and remove a file; password reset; expired session refresh.
- **Accessibility:** axe reported no problems on the pages tested, at 360, 768 and 1280px. Keyboard reordering keeps focus, dialogs start on Cancel, and focus returns to the button that opened them.
- **Small screens:** no page scrolls sideways at 360px, even with 100-character words, a wide table and a long code block.

### Problems found and fixed

- A file named just `pdf`, with no extension, was accepted as a PDF.
- Long words without spaces made pages scroll sideways on phones.
- Two code examples in one lesson had the same screen reader label.
- Sign up, log in and password reset could reveal whether an email had an account.

## 3. Still to do on the live site

- [ ] Repeat the five security checks and fill in the last column above
- [ ] Sign up, confirm by email, log in and log out with real Supabase Auth
- [ ] Sign up with an email that already has an account, and check that the page looks the same as for a new one
- [ ] Upload, download and remove a file with real Supabase Storage. Confirm it refuses a file over 10 MB and a wrong type
- [ ] Reset a password using the real email
- [ ] Complete the manual checks in [DESIGN.md](DESIGN.md#tests), including Narrator, which wasn't tested
- [ ] Play a YouTube and a Vimeo video. Local tests checked only that the player is added to the page
