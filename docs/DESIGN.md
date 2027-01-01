# Learncairn: Interface Design

**Status:** Part 1, 2026-12-22. Part 2 is in section 8, approved 2027-01-01. Related: [PRD](PRD.md) · [Architecture](ARCHITECTURE.md)

[BRANDING.md](BRANDING.md) defines the colours, fonts, logo, tokens and voice. This document says how to use them on screens. If a colour or size changes, change it there.

## 1. Principles

1. **Show the path.** Order is what learners come for, so the numbered syllabus is the most prominent part of a course.
2. **Always show the state.** Draft, published, locked and enrolled are written in words, not shown by colour alone.
3. **One main action per screen.** Only one filled Lake button; the others are outlined or plain links.
4. **Quiet while reading.** Lesson pages have no decoration competing with the content.

## 2. Foundations

### Type

| Style | Font | Size / line height | Use |
|---|---|---|---|
| Display | Bricolage Grotesque 700 | 40 / 44px (32 / 36 on phones) | Home headline |
| H1 | Bricolage Grotesque 700 | 32 / 38px (28 / 34 on phones) | Page title |
| H2 | Bricolage Grotesque 600 | 24 / 30px | Section |
| H3 | Bricolage Grotesque 600 | 18 / 24px | Card or module title |
| Lesson text | Atkinson Hyperlegible 400 | 18 / 30px | Lesson content |
| Body | Atkinson Hyperlegible 400 | 16 / 24px | Everything else |
| Small | Atkinson Hyperlegible 400 | 14 / 20px | Captions, badges |

Lesson text is at most 68 characters wide.

### Layout

| Width | Layout |
|---|---|
| Under 640px | One column, 16px side margins |
| 640–1023px | Two-column card grid, 24px margins |
| 1024px and up | Three-column card grid, content up to 1120px wide |

Cards are flat: white, a 1px Divider border and a 12px radius. Only menus and dialogs have a shadow.

## 3. Navigation

- **Everyone:** logo, Courses
- **Signed out:** Log in, Sign up
- **Learner:** My Learning, account menu
- **Instructor:** Studio, account menu

On phones, the links move into a menu button. The logo and the button stay visible.

## 4. Screens

### Home

Headline with the tagline, one sentence of explanation, a **Browse courses** button, and up to three recent courses. A smaller link invites instructors to sign up.

### Catalog

```text
+------------------------------------------------------+
| Courses                                              |
| [ Search courses                         ] [Search]  |
| Category [All v]   Level [All v]      Clear filters  |
| 12 courses                                           |
| +---------------+ +---------------+ +--------------+ |
| | Design        | | Data          | | Programming  | |
| | Course title  | | Course title  | | Course title | |
| | Short summary | | Short summary | | Short summary| |
| | By Name       | | By Name       | | By Name      | |
| | Beginner      | | Intermediate  | | Beginner     | |
| | 3 modules,    | | 5 modules,    | | 4 modules,   | |
| | 12 lessons    | | 20 lessons    | | 9 lessons    | |
| | 48 enrolled   | | 7 enrolled    | | 0 enrolled   | |
| +---------------+ +---------------+ +--------------+ |
+------------------------------------------------------+
```

The course title is the link. Cards have no placeholder images, because Part 1 has no cover images.

### Course page

```text
+----------------------------------+-------------------+
| Design / Beginner                | [Enroll in course]|
| Course title                     | Free              |
| Summary                          | 48 enrolled       |
|                                  | 3 modules,        |
| Syllabus                         | 12 lessons        |
|  1  Module title                 +-------------------+
|  |   1.1  Lesson title   Locked  | Instructor        |
|  |   1.2  Lesson title   Locked  | Name              |
|  2  Module title                 | Headline          |
|      2.1  Lesson title   Locked  | Bio               |
| About this course                |                   |
+----------------------------------+-------------------+
```

A vertical line connects the module numbers, like a trail. On phones, the enroll panel comes straight after the summary.

| Viewer | Main button |
|---|---|
| Visitor | Enroll in course (goes to login, then returns) |
| Learner | Enroll in course |
| Enrolled learner | Go to first lesson |
| Owner | Edit course. Lessons aren't marked Locked, because the owner can open them |
| Other instructor | None; "Enroll with a learner account" |

### Lesson

- **Order:** link back to the course, lesson title, video, text, resources, then previous and next lesson.
- **Side list:** the syllabus sits on the left from 1024px, with the current lesson marked. Below that, it's a "Course contents" button.
- **Locked:** the title, "Enroll to open this lesson." and the enroll button. No blurred fake content.

### My Learning

A list of course cards with title, instructor, and module and lesson counts, newest enrollment first. The button is **Open course**.

Part 2 adds progress stones and bookmarks: see [section 8](#8-part-2-classroom-quizzes-and-tutor).

### Studio: course list

Each row has the title, a Draft or Published badge, the enrollment count and **Edit**. The main button is **New course**.

### Studio: course editor

```text
+------------------------------------------------------+
| < Studio                                             |
| Course title   [Draft]   [View course]  [Publish]    |
|------------------------------------------------------|
| Details: title, summary, description, category, level|
|                                       [Save details] |
|------------------------------------------------------|
| Modules                               [Add module]   |
|  1  Module title  [Published]  [Up] [Down]  [More v] |
|      1.1 Lesson title  [Draft] [Up] [Down]  [More v] |
|      [Add lesson]                                    |
|  2  Module title  [Draft]      [Up] [Down]  [More v] |
+------------------------------------------------------+
```

- **Reordering uses Up and Down buttons.** They work with touch, keyboard and screen readers. Drag and drop can be added later.
- **More** contains Edit or Rename, Publish or Unpublish, and Delete.
- If a published lesson sits in a draft module, say so: "Hidden because its module is a draft."
- If the course can't be published yet, explain why next to the button.

### Studio: lesson editor

Title, video link, Markdown with **Write** and **Preview** tabs, resources, and **Save lesson**. Warn before leaving with unsaved changes.

### Log in and sign up

One narrow column. Signup asks for the role with two large radio options: **I want to learn** and **I want to teach**, with the note "You can't change this later."

## 5. Components

| Component | Rules |
|---|---|
| **Button** | Primary: Lake with Mist text. Secondary: outlined. Destructive: Error. At least 44px high. While working, change the label ("Saving…"), set `aria-disabled` and ignore clicks, so keyboard focus isn't lost |
| **Badge** | Draft: Stone outline. Published: Success text and outline. Enrolled: Slate on Lichen |
| **Field** | Label always visible above it; hint below; Input border colour |
| **Error message** | Below its field, says how to fix it, linked to the field for screen readers |
| **Notice** | Confirms a save or explains a failure; announced to screen readers |
| **Dialog** | Native `<dialog>`. Only for deleting, and for unpublishing a course with learners. The button names the action: "Delete lesson" |
| **Resource row** | File name, type, size, and Download or Remove |

Lichen marks only the logo, the Enrolled badge and progress.

## 6. States and wording

| Situation | Message |
|---|---|
| No search results | No courses match your search. Try fewer words or clear the filters. |
| Empty catalog | There are no published courses yet. |
| Empty studio | You haven't created a course yet. Start with a title and a short summary. |
| Course without modules | Add your first module to start building the path. |
| Page not found | We can't find that page. It may have been unpublished. |
| File too large | This file is larger than 10 MB. Choose a smaller file. |
| Wrong file type | Use a PDF, ZIP, TXT, CSV, PNG or JPEG file. |
| Upload failed | The upload didn't finish. Check your connection and try again. |
| Save failed | Your changes weren't saved. Try again. |
| Log in failed | That email and password don't match an account. Check both and try again. If you've just signed up, confirm your email first. |
| Signed up | Check your email. If that email is new to Learncairn, we've sent it a link to confirm your account. |
| Unpublish with learners | 48 learners will lose access until you publish this course again. |

Keep what the user typed after any error. Other wording is in the Voice section of [BRANDING.md](BRANDING.md#voice).

## 7. Accessibility

**Target:** WCAG 2.2 AA. Decided 2026-12-22.

### Decisions

| # | Topic | Decision |
|---|---|---|
| X1 | Keyboard | Use native links, buttons, form fields and `<dialog>`, not clickable `div`s. Focus order follows the page order; never use a positive `tabindex`. The first Tab stop on every page is **Skip to main content**. |
| X2 | Dialogs | Escape closes them. Focus starts on **Cancel** and returns to the button that opened the dialog. After a deletion, that button is gone, so focus moves to the list's heading. |
| X3 | Focus | One global style: 2px Lake outline, 2px gap, for all controls. The header isn't sticky, so it can't cover the focused item. |
| X4 | Reordering | Focus stays on the button that was pressed. After the save, announce "Lesson title moved to position 2 of 5." If the save fails, restore the old order and announce that. |
| X5 | Ends of a list | The first item's Up and the last item's Down use `aria-disabled`, not `disabled`. A disabled button would drop focus just as an item reaches the top or bottom. |
| X6 | Page headings | One H1 per page (see the table below). Choose the heading level by structure, and the size by style. |
| X7 | Markdown headings | Shift every heading down one level: `#` becomes H2, `##` becomes H3, and so on, stopping at H6. The editor hint says "Start with # and don't skip levels." |
| X8 | Video | The embed's title is "Video: " plus the lesson title. The editor hint asks instructors to choose videos with captions. |
| X9 | Icon-only buttons | Up, Down, More and the phone menu get an `aria-label` that names the item, such as "Move Introduction up". All other buttons show text. Icons are hidden from screen readers. |
| X10 | Small screens | Page content wraps at 360px, including long words and links. Code blocks and tables scroll inside their own box, which can be focused and scrolled with the keyboard. |
| X11 | Touch size | Buttons, including Up and Down, are at least 44 by 44px. On phones, a row's buttons go below its title. |
| X12 | Motion | Only 150ms opacity fades on menus, dialogs and notices. No sliding, looping or smooth scrolling. With reduced motion on, everything appears instantly. |

### H1 for each page

| Page | H1 | Below it |
|---|---|---|
| Home | The tagline | Section titles H2, course cards H3 |
| Catalog | Courses | Course cards H2 |
| Course page | Course title | Syllabus, Instructor, About H2; modules H3 |
| Lesson | Lesson title | Markdown from H2; Resources H2 |
| My Learning | My Learning | Course cards H2 |
| Studio | Studio | Courses H2 |
| Course editor | Course title | Details, Modules H2; each module H3 |
| Lesson editor | Lesson title | Content, Resources H2 |
| Instructor profile | Your instructor profile | None |
| Log in, Sign up | Log in / Sign up | None |

Lesson names in a syllabus are list items, not headings. The logo is never the H1.

### Base styles

```css
:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.lesson-content {
  overflow-wrap: anywhere;
}

.lesson-content pre,
.lesson-content .table-scroll {
  overflow-x: auto;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
  }
}
```

Wrap each Markdown table in `.table-scroll`. Give code blocks and table wrappers `tabindex="0"`, `role="region"` and a label such as "Code example".

### Tests

Tick these on the live site before submitting Part 1. They're unticked because nothing is built yet.

- [ ] **Keyboard (X1, X2):** without a mouse, sign up, publish a course, enroll and open a lesson
- [ ] **Focus (X3):** tab through every page; the outline is always visible
- [ ] **Reordering (X4, X5):** move an item to the top and bottom with the keyboard; focus stays, and a screen reader (Narrator on Windows) reads the new position
- [ ] **Headings (X6, X7):** the accessibility checker reports one H1 and no skipped levels
- [ ] **Labels (X8, X9):** Narrator reads a useful name for every video and icon button
- [ ] **Small screen (X10, X11):** at 360px wide, no page scrolls sideways, even with a long title, a long link, a wide table and a code block
- [ ] **Motion (X12):** turn off animation effects in Windows settings; nothing fades
- [ ] **Automatic check:** Lighthouse or axe DevTools reports no accessibility errors on each page

Automatic checkers find only some problems, so the manual tests still matter.

### Limits

Learncairn can't guarantee what instructors add. A lesson may still skip a heading level or use a video without captions; the editor hints reduce this but don't prevent it.

## 8. Part 2: classroom, quizzes and tutor

Designs for every screen and state are in [`docs/screenshots/part-2`](screenshots/part-2). Where this section differs from section 4, this one applies.

### Classroom

- **A slim bar replaces the site header:** Back to course, course progress, and buttons for Contents, Tutor and Notes.
- **From 1024px,** the lesson sits between the contents and one side panel. Below that, each panel opens over the lesson as a dialog. Escape closes it and focus returns to its button.
- **The filled button** is **Mark as complete**, then **Next**. Focus moves to it after each change.
- **Stones** show finished modules only, always beside the same facts in words.
- **The tutor** names the lesson section it used and says it can make mistakes. Screen readers hear the finished answer, not each word.
- **Notes** save after a pause and say "Saved". A failed save keeps the text and offers Try again.

### Quizzes

- One question at a time. Numbered buttons move between questions; filled ones have an answer.
- **The clock** always shows the time as text. It's announced at 5 minutes, 1 minute and the end, never every second.
- **Check your answers** comes before submitting and points out missing answers.
- **At the deadline,** the page says the saved answers were submitted. If an answer arrived too late, the result says so.
- Badges: **Passed** in Success, **Not passed** in Error.

### H1 for each page

| Page | H1 |
|---|---|
| Quiz start, quiz editor | Module N quiz |
| Taking a quiz | Question N of N, then Check your answers, or Time's up |
| Result | You passed / Not passed yet |
| Question editor | New question / Edit question |
