# Week 5 — Capstone Part 2: Interactive Classroom, Timed Quizzes & Grounded AI Tutor

**Devatrix Technologies · Frontend & Full-Stack Web Engineering**  
**Engineering Fellowship Program · Cohort 2026–27**  
**Sprint:** Week 5 of 6 · Capstone Part 2 of 3

---

## Program Information

| Item | Details |
|---|---|
| Sprint phase | Capstone Project — Part 2 of 3 (Week 5 of 6) |
| Program format | 100% remote / asynchronous virtual internship |
| Weekly commitment | 6–8 hours per week (flexible) |
| Repository policy | Public GitHub repository only; private repositories are not allowed |
| Weekly deadline | Sunday, 11:59 PM PKT |
| Grace cutoff | Monday, 11:59 PM PKT |
| Submission portal | [portal.devatrix.site](https://portal.devatrix.site) |

## Capstone Continuation

Continue building inside your existing **Week 4 Capstone repository**. This is Part 2 of 3; Part 3 concludes the Capstone in Week 6.

Use structured commits or milestone tags to distinguish the weekly work. Suggested tags:

- `part-1`
- `part-2`
- `final`

## What This Week Is About

Transform your course catalog into a rich learning experience by adding:

- Student progress tracking.
- A timed quiz assessment engine.
- An embedded, streaming AI Study Tutor grounded strictly in each lesson.

### Original Branding Required

Choose your own original:

- Product name.
- Tagline.
- Logo or app icon.
- UI theme.

Do not submit the project under a generic placeholder title.

## Architecture and Skills Practiced

This week's work focuses on:

- Progress state synchronization.
- Server-validated timed assessments.
- Grounded context injection for large language models (LLMs).
- Streaming chat persistence.
- Edge-case validation during active sprints.

## Approved Free APIs and Environment Setup

For the AI Tutor and flashcards, use either:

- Google Gemini API free tier.
- Groq API free tier.

Execute AI requests **server-side**, with lesson context scoping.

Use free tools, CPU runtimes, and public or synthetic data only. Do not enable paid billing or share secrets.

## Learning Resources — Official Documentation

- **Gemini API Quickstart** — Context-grounded tutoring and structured flashcard JSON generation.
- **Next.js Route Handlers** — Quiz grading enforcement and streaming tutor endpoints.

## Pre-flight Verification

Before building out the full feature, test the AI route:

1. Inject one complete sample lesson into your server-side AI route.
2. Ask a question that is covered by the lesson.
3. Ask an unrelated question.
4. Confirm that the tutor references the lesson for in-syllabus questions and gracefully declines or handles off-topic prompts.

## Tasks: Classroom, Quiz Engine and AI Study Tutor

### 1. Classroom Lesson Player

Build a distraction-free Classroom Lesson Player that:

- Tracks lesson completion state.
- Calculates live module and course progress percentages.
- Saves personal student bookmarks and notes for each lesson.

### 2. Timed MCQ Quiz Engine

Implement a timed multiple-choice quiz engine inside courses.

**Instructor capabilities:**
- Author and manage question banks.

**Student capabilities and assessment behaviour:**
- Take randomized quiz attempts.
- Use a real countdown timer.
- Automatically submit when the deadline expires.
- View attempt history.

**Server-side requirements:**
- Grade submissions on the server.
- Never expose correct answers in the client's initial state.

### 3. Streaming AI Study Tutor

Embed a streaming AI Study Tutor sidebar inside the classroom.

The tutor must:

- Be dynamically grounded in the content of the currently active lesson.
- Include a one-click **Practice Flashcards** generator for revision.

### 4. Edge-case Verification and Documentation

Verify and document these Part 2 edge cases:

- A student attempts to submit after the quiz has expired.
- Passing and failing score thresholds.
- AI prompt injection.
- AI provider timeout handling.

### 5. Repository and Deployment Update

- Push all Part 2 work cleanly to the same Capstone repository used for Week 4.
- Update the live Vercel deployment.

## Repository Structure and Submission Guidelines

Use **one shared public Capstone repository** across Weeks 4–6. Push weekly updates using clear commits or milestone tags.

Before submitting, include the following:

| Path / File | Purpose |
|---|---|
| `src/` or `notebooks/` | All runnable scripts, application source code, or modular notebooks for the week's task. |
| `README.md` | Clear problem summary, step-by-step setup and run commands, sample outputs or screenshots, and known limitations. |
| `requirements.txt` or `package.json` (as applicable) | Reproducible environment/dependency list, plus test results if applicable. |
| `.env.example` | Placeholder environment keys only. |
| `.gitignore` | Prevents environment files and other private or unwanted files from being committed. |

**Never push** `.env` files, real API keys, or private records.

## What You Must Submit

Submit the following through the program's Classwork area:

1. The same public Capstone GitHub repository URL used for Part 1.
2. The updated live Vercel deployment URL.
3. Quiz grading verification notes.
4. The Part 2 milestone commit or tag.

Submit your public repository URL inside [Classwork at portal.devatrix.site](https://portal.devatrix.site). Private repositories fail validation.

## Weekly Acceptance Checks

The following checks will be tested this week:

- [ ] Quiz answers cannot be inspected in network responses before submission.
- [ ] Timer expiration locks grading properly.
- [ ] The AI tutor references the active lesson material.
- [ ] Student progress persists accurately.

## General Instructions and Evaluation Policy

1. **Public GitHub submission:** Submit your public repository URL inside Classwork at [portal.devatrix.site](https://portal.devatrix.site). Private repositories fail validation.
2. **Self-paced and free tools:** Use free tools, CPU runtimes, and public/synthetic data only. Never enable paid billing or share secrets.
3. **Originality and attribution:** Submit your own implementation. Copied tutorials will be disqualified. Credit any external datasets or references.
4. **Certification and top performers:** Completing all six sprints earns the Completion Certificate ([devatrix.site/verify](https://devatrix.site/verify)). Top Performers earn a Letter of Recommendation (LOR) and full-time role consideration.

---

**Devatrix Technologies**  
Website: [www.devatrix.site](https://www.devatrix.site)  
Email: devatrixtechnologies@gmail.com  
WhatsApp Support: +92 315 6179410  
Lahore, Pakistan
