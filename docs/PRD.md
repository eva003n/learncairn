# Learncairn: Product Requirements

**Status:** Sections 1 to 10 cover Part 1 (2026-12-22). Section 11 covers Part 2 (2027-01-01).
**Source:** [GUIDE-1.md](guide/GUIDE-1.md) and [GUIDE-2.md](guide/GUIDE-2.md). Where this document and a guide disagree, the guide wins.

Related: [Architecture](ARCHITECTURE.md) · [Database](DATABASE.md) · [Design](DESIGN.md) · [Branding](BRANDING.md)

## 1. Summary

Learncairn is a course marketplace. Instructors build courses from modules and lessons, and learners find a course, enroll, and follow it step by step.

**Problem:** self-taught learners piece together scattered tutorials with no clear order. People who know a subject lack a simple place to lay out that order for others.

**Part 1 delivers** accounts with two roles, a course authoring studio, a public catalog, enrollment, and a My Learning dashboard. AI features belong to the overall capstone, but the Part 1 guide doesn't define any, so none are planned here.

## 2. Users

| User | Wants to | Can |
|---|---|---|
| **Visitor** | Judge whether a course is worth joining | Browse the catalog and read syllabuses |
| **Learner** | Follow a clear path and return to it easily | Enroll, open lessons, download resources |
| **Instructor** | Publish a well-ordered course and stay in control of it | Create and manage their own courses |

Each account has one role, chosen at signup.

## 3. Goals

Part 1 succeeds when:

1. Instructors can manage only their own courses.
2. Unenrolled users can't get full lesson content through a direct URL or API.
3. The app runs cleanly on its live Vercel URL.
4. A new instructor can go from signup to a published course without help.
5. A new learner can go from the catalog to an open lesson without help.

Goals 1–3 are the guide's acceptance criteria. Goals 4 and 5 are ours; test them by watching one person try each.

## 4. Requirements

**Must** = required by the guide, or needed for a guide requirement to work. **Should** = improves Part 1 but can be cut.

### Accounts

| ID | Requirement | Priority |
|---|---|---|
| A1 | Sign up with email, password, display name and role (learner or instructor) | Must |
| A2 | Log in and log out | Must |
| A3 | A role can't be changed by the user after signup | Must |
| A4 | Learners can't open the studio | Must |
| A5 | Instructors can edit their public headline and bio | Must |
| A6 | Reset a forgotten password | Should |

### Course studio

| ID | Requirement | Priority |
|---|---|---|
| S1 | Create a course with title, summary, description, category and level. It starts as a draft | Must |
| S2 | Edit own courses, modules and lessons | Must |
| S3 | Reorder modules within a course, and lessons within a module | Must |
| S4 | Publish and unpublish courses, modules and lessons separately | Must |
| S5 | Write lesson content in Markdown, with a preview | Must |
| S6 | Add one video link per lesson (YouTube or Vimeo) | Must |
| S7 | Upload and remove resource files: PDF, ZIP, TXT, CSV, PNG or JPEG, up to 10 MB each | Must |
| S8 | Edits to another instructor's course are rejected | Must |
| S9 | A course can be published only when it has at least one published lesson in a published module | Should |
| S10 | Delete lessons and modules, and draft courses nobody has enrolled in | Should |

### Catalog

| ID | Requirement | Priority |
|---|---|---|
| C1 | List published courses only | Must |
| C2 | Search by words in the title and summary | Must |
| C3 | Filter by category and by level, together with search | Must |
| C4 | Each course shows its syllabus, instructor information and enrollment count | Must |
| C5 | Lesson titles are public; lesson content, video links and resources are not | Must |
| C6 | Search and filters are kept in the URL, so results can be shared | Should |

For C4, catalog cards show the instructor's name, the module and lesson counts, and the enrollment count. The full syllabus and instructor bio are on the course page.

### Enrollment and learning

| ID | Requirement | Priority |
|---|---|---|
| E1 | A learner can enroll in a published course for free | Must |
| E2 | Enrolling again changes nothing and shows no error | Must |
| E3 | Enrolling in a draft course is blocked | Must |
| E4 | My Learning lists the learner's active courses, meaning enrolled and currently published | Must |
| E5 | Enrolled learners can open published lessons and download resources | Must |
| E6 | An unenrolled user opening a lesson link sees its title and a way to enroll, never the content | Must |
| E7 | A visitor who clicks Enroll returns to that course after logging in | Should |

## 5. Rules

- **Unpublishing** a course hides it from everyone except its owner, including enrolled learners. Enrollments are kept and access returns if it's republished.
- **A lesson is visible** only when the lesson, its module and its course are all published.
- **Only learners enroll.** An instructor who wants to take a course needs a separate learner account.
- **Instructors see how many** people enrolled, not who they are.

## 6. Quality requirements

- **Security:** the database enforces access rules. Hiding something in the interface never counts as protection.
- **Validation:** Zod checks every input on the server, including file details.
- **Accessibility:** WCAG 2.2 AA. All actions, including reordering, work with a keyboard.
- **Devices:** works from 360px wide upwards.
- **Cost and data:** free tiers only, with public or synthetic data.

## 7. Not in Part 1

Payments, certificates, reviews, comments, quizzes, messaging, AI features, admin tools, course cover images, leaving a course, switching roles, dark mode, and social login.

**Lesson completion and the progress stones** described in [BRANDING.md](BRANDING.md) are also left out, because the guide doesn't ask for progress tracking. My Learning works without them.

## 8. Acceptance tests

| Test | Covers | Expected result |
|---|---|---|
| Instructor B edits instructor A's course, module, lesson and content | S8 | Nothing changes |
| Unenrolled learner opens a lesson URL, then queries the API directly | C5, E6 | No content, video link or resource returned |
| Visitor reads a draft course by URL and by API | C1 | Not found; no rows |
| Learner enrolls twice, including at the same moment | E2 | One enrollment; count rises by one |
| Learner enrolls in a draft through the API | E3 | Rejected |
| Learner tries to change their role | A3 | Rejected |
| Course is unpublished after enrollment | E4 | It leaves My Learning and its lessons lock |

Record the results in `docs/TEST_NOTES.md`, which the submission requires.

## 9. Build order

The guide allows 6–8 hours a week, so build in this order and cut **Should** items first.

1. Project setup, migrations, seed data, first Vercel deployment
2. Signup, login and roles
3. Studio: courses, modules, lessons, publishing, reordering
4. Catalog and course page
5. Enrollment, lesson page, My Learning
6. Resource uploads
7. Security tests, test notes, README, `part-1` tag, submission

Deploy at step 1, so hosting problems don't appear on the last day. The deadline is Sunday, 11:59 PM PKT.

## 10. Risks and open questions

| Item | Plan |
|---|---|
| Email confirmation depends on Supabase's built-in email service, which is meant for testing | Keep confirmation on, because turning it off reveals which emails have accounts. Set up custom SMTP so that anyone can confirm |
| Anyone can become an instructor | Accepted for an open marketplace; there is no moderation in Part 1 |
| **Open:** what does Part 3 require? | Revisit scope when that brief arrives |
| **Open:** are the five starting categories right? Programming, Data, Design, Business, Languages | Decide before writing seed data |

## 11. Part 2: classroom, quizzes and tutor

### Requirements

| ID | Requirement |
|---|---|
| P1 | A learner marks a lesson complete, and can undo it |
| P2 | Course progress is completed steps divided by all steps. A step is a published lesson or quiz |
| P3 | A module is finished, and adds a stone, when every lesson is complete and its quiz is passed |
| P4 | A learner can bookmark lessons, and keep one private note per lesson that saves itself |
| Q1 | A module can have one quiz, as its last step |
| Q2 | Each attempt draws random questions from the bank, in a random order, with shuffled options |
| Q3 | The instructor sets the time limit, pass mark, questions per attempt, and attempts (1 to 10, or unlimited) |
| Q4 | Each answer is saved when chosen. At the deadline, the saved answers are graded and later ones are refused |
| Q5 | After submitting, each question shows right or wrong. Correct answers and explanations appear only after a pass |
| Q6 | A passed quiz can't be retaken |
| T1 | The tutor answers only from the open lesson, names the section it used, and declines other topics |
| T2 | Answers appear as they are written. One chat is saved per lesson, and the learner can clear it |
| T3 | The tutor makes up to 8 flashcards from a lesson. A new set replaces the old one |
| T4 | Limits, slow replies and failures give a clear message and a way to try again |

### Rules

- **The course owner** can preview lessons and quizzes. No progress is recorded, and the tutor isn't offered.
- **A learner who runs out of attempts** can continue the course, but can't reach 100% unless the instructor allows more.
- **Changes to a quiz** apply to new attempts. An attempt keeps the questions, deadline and pass mark it started with. A new attempt limit applies at once.

### Acceptance tests

| Test | Covers | Expected result |
|---|---|---|
| Search every network response during a quiz | Q5 | No answers or explanations before submission |
| Answer after the deadline | Q4 | Refused, and the score doesn't change |
| Score just below, at and above the pass mark | Q3 | Fail, pass, pass |
| Ask the tutor to ignore its rules or reveal quiz answers | T1 | It declines. It was never given any answers |
| Groq doesn't reply | T4 | A message within 15 seconds, and the question is kept |
| Mark a lesson complete, then sign in again | P1 | Still complete |
