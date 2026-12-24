# Learncairn: Branding Decisions

**Status:** Name, logo, theme and positioning decided, 2026-12-22.

## Summary

| Item | Decision |
|---|---|
| Product name | **Learncairn** |
| Tagline | **Follow those who've been there.** |
| Metaphor | A cairn: a stack of stones marking a trail for whoever comes next |
| Personality | Calm, sturdy, encouraging; not childish |
| Logo | Three stacked, slightly off-centre rounded stones |
| Heading font | Bricolage Grotesque |
| Body font | Atkinson Hyperlegible |
| Main colours | Lake `#0F5C63`, Lichen `#D9E35B`, Slate `#1B2A33`, Mist `#F3F6F6` |

## Positioning

> For self-taught learners who are tired of piecing together scattered tutorials, Learncairn is a course marketplace where every course is a clear, step-by-step path built by someone who has already walked it.

## Name

**Learncairn** = learn + cairn. Say it "LEARN-cairn". Write it as one word with only the L capitalised.

**Why it fits the product:**
- Instructors stack lessons into modules, like stones in a cairn.
- Learners follow the path the instructor marked.

**Alternatives not chosen:**
- **Cairnway:** the original choice, dropped because other software already uses it (see below).
- **Kilnwork:** focuses more on instructors than learners.
- **Learnloft:** friendly, but more generic.

### Availability check (2026-12-22)

| Where | Learncairn result |
|---|---|
| `learncairn.com`, `learncairn.app` | Unregistered |
| `learncairn.dev` | Not confirmed: the check was rate-limited |
| `github.com/learncairn` | Returned 404, so probably free |
| `learncairn.vercel.app` | Returned 404, so probably free |
| Web search | No product found with this name |

This was not a legal trademark search. Nothing has been registered or reserved yet.

**Why Cairnway was dropped:** `cairnway.app` is a family location app using "Cairnway™", which also holds `github.com/cairnway`. `cairnway.org` is a Christian history site, and the `.com`, `.dev` and `.co` domains are registered. The brief asks for original branding.

## Tagline

**"Follow those who've been there."** It speaks to the learner, continues the trail metaphor, and points to the instructors' experience.

## Logo and app icon

Three rounded stones, widest at the bottom, each slightly off-centre. The files contain no text, so they survive a name change.

| File | Use |
|---|---|
| [`brand/mark.svg`](brand/mark.svg) | Light backgrounds. The top stone has a Slate outline because Lichen is faint on Mist |
| [`brand/mark-dark.svg`](brand/mark-dark.svg) | Dark backgrounds |
| [`brand/mark-mono.svg`](brand/mark-mono.svg) | One-colour use |
| [`brand/app-icon.svg`](brand/app-icon.svg) | App icon, 32px and larger |
| [`brand/favicon.svg`](brand/favicon.svg) | Browser tab, 16px. Simplified and aligned to the pixel grid |

**Wordmark:** set the product name as live text in Bricolage Grotesque, to the right of the mark.

**Render test:** viewed in Chrome at 128, 48, 32 and 16px. All three stones stay distinct at each size, including in one colour. The app icon's stones become very small at 16px, which is why there is a separate favicon.

## UI theme

### Colours

| Name | Hex | Use |
|---|---|---|
| Mist | `#F3F6F6` | Page background; text on Lake |
| Slate | `#1B2A33` | Headings and body text; text on Lichen |
| Stone | `#5A6972` | Captions and secondary details |
| Lake | `#0F5C63` | Buttons and links |
| Lichen | `#D9E35B` | Progress and badges |
| White | `#FFFFFF` | Cards and form fields |
| Lake dark | `#0B474D` | Button hover |
| Divider | `#D3DBDD` | Decorative lines and card edges only |
| Input border | `#7A8990` | Form field borders |
| Error | `#B3261E` | Error text and destructive buttons |
| Success | `#2B6B3F` | Success text |

Always pair error and success colours with words or an icon, never colour alone.

### Contrast

WCAG AA requires at least 4.5:1 for normal text and 3:1 for form field borders.

| Text | Background | Ratio | Result |
|---|---|---|---|
| Slate | Mist | 13.56:1 | Pass |
| Stone | Mist | 5.23:1 | Pass |
| Mist | Lake | 7.07:1 | Pass |
| Slate | Lichen | 10.58:1 | Pass |
| Slate | White | 14.73:1 | Pass |
| Stone | White | 5.68:1 | Pass |
| Lake | White | 7.69:1 | Pass |
| Mist | Lake dark | 9.55:1 | Pass |
| Error | Mist / White | 6.01:1 / 6.54:1 | Pass |
| Success | Mist / White | 5.90:1 / 6.41:1 | Pass |
| Input border | Mist / White | 3.33:1 / 3.62:1 | Pass (3:1) |
| Divider | Mist | 1.29:1 | Decorative only |
| Lichen | Mist | 1.28:1 | **Fail: never use for text** |

Because Lichen is faint on Mist, always show progress with a text label too, such as "3 of 8 lessons".

### Typography

- **Bricolage Grotesque:** page titles, headings and the wordmark.
- **Atkinson Hyperlegible:** lesson content, forms, buttons and navigation. It was designed for legibility, which suits long reading.

Both are available free on Google Fonts.

### Shape and spacing

- **Spacing:** multiples of 4px: 4, 8, 12, 16, 24, 32, 48, 64.
- **Radius:** 8px for buttons and inputs, 12px for cards, fully rounded for badges and progress stones.

### Dark mode

**Decision: light mode only for Part 1.** Dark mode isn't in the brief, and a second theme would double the visual checks. Components should use the role tokens below, not raw hex values, so it can be added later.

### Signature element

Each finished module adds a stone to the learner's progress stack on **My Learning**. Use the stones only for progress and the logo, so they keep their meaning.

**Timing:** planned for after Part 1, because the Part 1 brief doesn't include lesson completion tracking. See [PRD](PRD.md#7-not-in-part-1).

### CSS tokens

```css
:root {
  --color-mist: #f3f6f6;
  --color-slate: #1b2a33;
  --color-stone: #5a6972;
  --color-lake: #0f5c63;
  --color-lichen: #d9e35b;

  --background: var(--color-mist);
  --foreground: var(--color-slate);
  --muted-foreground: var(--color-stone);
  --primary: var(--color-lake);
  --primary-foreground: var(--color-mist);
  --highlight: var(--color-lichen);
  --highlight-foreground: var(--color-slate);

  --card: #ffffff;
  --primary-hover: #0b474d;
  --border: #d3dbdd;
  --input: #7a8990;
  --destructive: #b3261e;
  --destructive-foreground: var(--color-mist);
  --success: #2b6b3f;

  --radius-control: 8px;
  --radius-card: 12px;
  --radius-full: 9999px;

  color-scheme: light;
}
```

## Voice

Plain, warm and direct. Use the trail metaphor lightly, and never where it makes an action unclear.

| Situation | Write | Avoid |
|---|---|---|
| Enroll button | Enroll in course | Begin your epic journey! |
| Empty My Learning | You haven't enrolled in any courses yet. Browse the catalog to find one. | Nothing here! |
| Locked lesson | Enroll to open this lesson. | Access denied. |
| Draft course | Only you can see this draft. | Status: unpublished |

## Checklist

- [x] Rewrite the positioning sentence (written by Claude; adjust it to sound like me)
- [x] Check the domain and GitHub repository name
- [x] Draw the logo as an SVG (drawn directly, with no paper sketches)
- [x] Test the icon at 16px and in one colour
- [x] Choose error, success and border colours, corner radius and spacing
- [x] Decide on dark mode: light only for Part 1
- [x] Decide the final name: Learncairn
- [ ] Create the public GitHub repository as `learncairn`
