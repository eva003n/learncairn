import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { as, createDatabase, createUser } from "../support/database";

// Part 2 rules, run against the real migrations: progress, quizzes and the tutor.

const DENIED = /permission denied|row-level security/;

type Question = { position: number; prompt: string; options: string[]; choice: number | null; is_right?: boolean; correct_option?: number; explanation?: string };
type Attempt = { seconds_left: number | null; submitted_at: string | null; score: number | null; passed: boolean | null; correct_count: number | null; late_answer: boolean; questions: Question[] };

let db: PGlite;
let owner: string, otherInstructor: string, learner: string, outsider: string;
let course: string, module_: string, lesson: string;

/** Every correct option reads "right", so tests can find it after shuffling. */
async function createQuiz(settings: { per?: number; pass?: number; tries?: number | null; bank?: number } = {}) {
  const { per = 5, pass = 70, tries = 3, bank = 8 } = settings;
  return as(db, owner, async (run) => {
    const [m] = await run<{ id: string }>("insert into modules (course_id, title) values ($1, 'M') returning id", [course]);
    await run("update modules set is_published = true where id = $1", [m.id]);
    const [q] = await run<{ id: string }>("insert into quizzes (module_id) values ($1) returning id", [m.id]);
    for (let n = 1; n <= bank; n++) {
      await run("insert into quiz_questions (quiz_id, prompt, options, correct_option, explanation) values ($1, $2, $3, 2, 'why')",
        [q.id, `Question ${n}`, ["a", "right", "c", "d"]]);
    }
    await run("update quizzes set questions_per_attempt = $2, pass_mark = $3, max_attempts = $4, is_published = true where id = $1", [q.id, per, pass, tries]);
    return q.id;
  });
}
const start = async (quiz: string, user = learner) =>
  (await as(db, user, (run) => run<{ id: string }>("select start_quiz_attempt($1) as id", [quiz])))[0].id;
const read = async (attempt: string, user = learner) =>
  (await as(db, user, (run) => run<{ a: Attempt | null }>("select get_quiz_attempt($1) as a", [attempt])))[0].a;
const save = async (attempt: string, position: number, choice: number | null, user = learner) =>
  (await as(db, user, (run) => run<{ s: string }>("select save_quiz_answer($1, $2, $3) as s", [attempt, position, choice])))[0].s;
const submit = (attempt: string, user = learner) => as(db, user, (run) => run("select submit_quiz_attempt($1)", [attempt]));
/** Moves the deadline into the past, as if the time had run out. */
const expire = (attempt: string) =>
  db.query("update quiz_attempts set started_at = now() - interval '20 minutes', expires_at = now() - interval '1 minute' where id = $1", [attempt]);

async function answer(attempt: string, right: number) {
  const { questions } = (await read(attempt))!;
  for (const [index, q] of questions.entries()) {
    const correct = q.options.indexOf("right") + 1;
    await save(attempt, q.position, index < right ? correct : (correct % q.options.length) + 1);
  }
}
async function take(quiz: string, right: number) {
  const attempt = await start(quiz);
  await answer(attempt, right);
  await submit(attempt);
  return (await read(attempt))!;
}

beforeAll(async () => {
  db = await createDatabase();
  owner = await createUser(db, "a@example.com", { role: "instructor" });
  otherInstructor = await createUser(db, "b@example.com", { role: "instructor" });
  learner = await createUser(db, "l@example.com", { role: "learner" });
  outsider = await createUser(db, "o@example.com", { role: "learner" });
  [course, module_, lesson] = await as(db, owner, async (run) => {
    const [c] = await run<{ id: string }>("insert into courses (title, slug, summary, category_slug, level) values ('A course', 'a-course', 'S', 'data', 'beginner') returning id");
    const [m] = await run<{ id: string }>("insert into modules (course_id, title) values ($1, 'M') returning id", [c.id]);
    const [l] = await run<{ id: string }>("insert into lessons (module_id, title) values ($1, 'L') returning id", [m.id]);
    await run("update lessons set is_published = true where id = $1", [l.id]);
    await run("update modules set is_published = true where id = $1", [m.id]);
    await run("update courses set is_published = true where id = $1", [c.id]);
    return [c.id, m.id, l.id];
  });
  await as(db, learner, (run) => run("insert into enrollments (course_id) values ($1)", [course]));
}, 60_000);

describe("study records", () => {
  const writes = [
    ["lesson_progress", "insert into lesson_progress (lesson_id) values ($1)"],
    ["lesson_bookmarks", "insert into lesson_bookmarks (lesson_id) values ($1)"],
    ["lesson_notes", "insert into lesson_notes (lesson_id, body) values ($1, 'Private')"],
    ["flashcard_sets", "insert into flashcard_sets (lesson_id, cards) values ($1, '[]')"],
    ["tutor_messages", "insert into tutor_messages (lesson_id, role, content) values ($1, 'user', 'Hi')"],
  ] as const;

  it.each(writes)("%s: only an enrolled learner can write, and only they can read", async (table, sql) => {
    await as(db, learner, (run) => run(sql, [lesson]));
    expect(await as(db, learner, (run) => run(`select * from ${table}`))).toHaveLength(1);
    for (const user of [outsider, owner, otherInstructor]) {
      expect(await as(db, user, (run) => run(`select * from ${table}`))).toEqual([]);
      await expect(as(db, user, (run) => run(sql, [lesson]))).rejects.toThrow(DENIED);
    }
    await expect(as(db, null, (run) => run(`select * from ${table}`))).rejects.toThrow(DENIED);
  });

  it.each(writes)("%s: nobody can write as someone else", async (table) => {
    await expect(as(db, outsider, (run) => run(`insert into ${table} (learner_id, lesson_id) values ($1, $2)`, [learner, lesson]))).rejects.toThrow(DENIED);
  });

  it("keeps one completion per lesson, and lets the learner undo it", async () => {
    await expect(as(db, learner, (run) => run("insert into lesson_progress (lesson_id) values ($1)", [lesson]))).rejects.toThrow(/duplicate key/);
    expect(await as(db, learner, (run) => run("delete from lesson_progress where lesson_id = $1 returning lesson_id", [lesson]))).toHaveLength(1);
  });

  it("replaces a note instead of adding a second one, and limits its length", async () => {
    const upsert = "insert into lesson_notes (lesson_id, body) values ($1, $2) on conflict (learner_id, lesson_id) do update set lesson_id = excluded.lesson_id, body = excluded.body";
    await as(db, learner, (run) => run(upsert, [lesson, "Second"]));
    expect(await as(db, learner, (run) => run("select body from lesson_notes"))).toEqual([{ body: "Second" }]);
    await expect(as(db, learner, (run) => run(upsert, [lesson, "x".repeat(5001)]))).rejects.toThrow(/check constraint/);
  });
});

describe("quiz answers stay secret", () => {
  it("gives learners and visitors no way to read the bank or the drawn questions", async () => {
    const quiz = await createQuiz();
    await start(quiz);
    for (const user of [learner, outsider, otherInstructor]) {
      expect(await as(db, user, (run) => run("select * from quiz_questions"))).toEqual([]);
    }
    await expect(as(db, null, (run) => run("select * from quiz_questions"))).rejects.toThrow(DENIED);
    for (const user of [learner, owner, null]) {
      await expect(as(db, user, (run) => run("select * from quiz_attempt_questions"))).rejects.toThrow(DENIED);
    }
  });

  it("sends no sign of the answer before submission", async () => {
    const attempt = await start(await createQuiz());
    await answer(attempt, 5);
    const open = (await read(attempt))!;
    for (const q of open.questions) expect(Object.keys(q).sort()).toEqual(["choice", "options", "position", "prompt"]);
    expect(open).toMatchObject({ score: null, passed: null, correct_count: null, submitted_at: null });
    const [row] = await as(db, learner, (run) => run("select score, passed, correct_count from quiz_attempts where id = $1", [attempt]));
    expect(row).toEqual({ score: null, passed: null, correct_count: null });
  });

  it("shows right and wrong after a fail, but the answers only after a pass", async () => {
    const quiz = await createQuiz();
    const failed = await take(quiz, 3);
    expect(failed.questions.filter((q) => q.is_right)).toHaveLength(3);
    for (const q of failed.questions) {
      expect(q).not.toHaveProperty("correct_option");
      expect(q).not.toHaveProperty("explanation");
    }
    const passed = await take(quiz, 4);
    for (const q of passed.questions) expect(q.options[q.correct_option! - 1]).toBe("right");
    expect(passed.questions[0].explanation).toBe("why");
  });
});

describe("grading thresholds", () => {
  it.each([
    [5, 70, 3, 60, false], [5, 70, 4, 80, true], // around the default pass mark
    [5, 80, 4, 80, true], [5, 81, 4, 80, false], // exactly on the mark passes
    [3, 67, 2, 66, false], [3, 66, 2, 66, true], // 66.67% isn't rounded up to a pass
    [5, 1, 0, 0, false], [5, 100, 5, 100, true],
  ])("%i questions, pass mark %i%%, %i right: %i%%, passed %s", async (per, pass, right, score, passed) => {
    expect(await take(await createQuiz({ per, pass }), right)).toMatchObject({ score, passed, correct_count: right });
  });

  it("counts a question without an answer as wrong", async () => {
    const attempt = await start(await createQuiz());
    await submit(attempt);
    expect(await read(attempt)).toMatchObject({ score: 0, passed: false });
  });
});

describe("the deadline", () => {
  it("ignores an answer that arrives late, and grades what was saved", async () => {
    const attempt = await start(await createQuiz());
    await answer(attempt, 3);
    await expire(attempt);
    const q = (await db.query<{ position: number; correct_option: number }>(
      "select position, correct_option from quiz_attempt_questions where attempt_id = $1 and choice <> correct_option limit 1", [attempt])).rows[0];
    expect(await save(attempt, q.position, q.correct_option)).toBe("late");
    expect(await read(attempt)).toMatchObject({ score: 60, passed: false, late_answer: true });
    expect(await save(attempt, q.position, q.correct_option)).toBe("late");
    expect((await read(attempt))!.score).toBe(60);
  });

  it("grades an abandoned attempt the next time it is read, at the deadline", async () => {
    const attempt = await start(await createQuiz());
    await answer(attempt, 4);
    await expire(attempt);
    await as(db, learner, (run) => run("select close_expired_attempts()"));
    const rows = await as(db, learner, (run) => run("select passed, submitted_at = expires_at as at_deadline from quiz_attempts where id = $1", [attempt]));
    expect(rows).toEqual([{ passed: true, at_deadline: true }]);
  });

  it("accepts a late submit but grades only the saved answers", async () => {
    const attempt = await start(await createQuiz());
    await answer(attempt, 2);
    await expire(attempt);
    await submit(attempt);
    expect(await read(attempt)).toMatchObject({ score: 40, seconds_left: null });
  });

  it("locks the answers once submitted", async () => {
    const attempt = await start(await createQuiz());
    await submit(attempt);
    expect(await save(attempt, 1, 1)).toBe("closed");
    expect((await read(attempt))!.questions[0].choice).toBeNull();
  });

  it("does not let a learner move the deadline or set a score", async () => {
    const attempt = await start(await createQuiz());
    for (const change of ["expires_at = now() + interval '1 day'", "score = 100", "passed = true"]) {
      await expect(as(db, learner, (run) => run(`update quiz_attempts set ${change} where id = $1`, [attempt]))).rejects.toThrow(DENIED);
    }
    await expect(as(db, learner, (run) => run("select private.grade_attempt($1)", [attempt]))).rejects.toThrow(DENIED);
  });
});

describe("attempts", () => {
  it("returns the open attempt instead of starting a second one", async () => {
    const quiz = await createQuiz();
    expect(await start(quiz)).toBe(await start(quiz));
  });

  it("stops at the limit, and has no limit when it is unset", async () => {
    const limited = await createQuiz({ tries: 2 });
    await take(limited, 0);
    await take(limited, 0);
    await expect(start(limited)).rejects.toThrow(/quiz_no_attempts_left/);
    const unlimited = await createQuiz({ tries: null });
    for (let n = 0; n < 4; n++) await take(unlimited, 0);
    await expect(start(unlimited)).resolves.toBeTruthy();
  });

  it("ends once the quiz is passed", async () => {
    const quiz = await createQuiz();
    await take(quiz, 5);
    await expect(start(quiz)).rejects.toThrow(/quiz_already_passed/);
  });

  it("draws different questions and shuffles the options", async () => {
    const quiz = await createQuiz({ per: 3, bank: 30, tries: null });
    const draws = new Set<string>(), orders = new Set<string>();
    for (let n = 0; n < 6; n++) {
      const { questions } = await take(quiz, 0);
      expect(new Set(questions.map((q) => q.prompt)).size).toBe(3);
      draws.add(questions.map((q) => q.prompt).join());
      for (const q of questions) orders.add(q.options.join());
    }
    expect(draws.size).toBeGreaterThan(1);
    expect(orders.size).toBeGreaterThan(1);
  });

  it("is closed to everyone who isn't enrolled, and to unpublished quizzes", async () => {
    const quiz = await createQuiz();
    for (const user of [outsider, owner, otherInstructor]) await expect(start(quiz, user)).rejects.toThrow(/quiz_not_available/);
    await expect(as(db, null, (run) => run("select start_quiz_attempt($1)", [quiz]))).rejects.toThrow(DENIED);
    await as(db, owner, (run) => run("update quizzes set is_published = false where id = $1", [quiz]));
    await expect(start(quiz)).rejects.toThrow(/quiz_not_available/);
  });

  it("keeps one learner out of another's attempt", async () => {
    const attempt = await start(await createQuiz());
    expect(await read(attempt, outsider)).toBeNull();
    await expect(save(attempt, 1, 1, outsider)).rejects.toThrow(/attempt_not_found/);
    await expect(submit(attempt, outsider)).rejects.toThrow(/attempt_not_found/);
    for (const user of [outsider, owner]) expect(await as(db, user, (run) => run("select * from quiz_attempts"))).toEqual([]);
  });

  it.each([[99, 1], [1, 9], [1, null]])("rejects an answer that can't exist: question %s, option %s", async (position, choice) => {
    const attempt = await start(await createQuiz());
    await expect(save(attempt, position, choice)).rejects.toThrow(/answer_not_valid|check constraint/);
  });

  it("is not changed by later edits to the quiz", async () => {
    const quiz = await createQuiz();
    const attempt = await start(quiz);
    await answer(attempt, 4);
    await as(db, owner, (run) => run("update quizzes set pass_mark = 100 where id = $1", [quiz]));
    await as(db, owner, (run) => run("update quiz_questions set options = '{x,y}', correct_option = 1 where quiz_id = $1", [quiz]));
    await submit(attempt);
    expect(await read(attempt)).toMatchObject({ score: 80, passed: true });
  });
});

describe("authoring", () => {
  it("only lets the owner write questions and settings", async () => {
    const quiz = await createQuiz();
    for (const user of [otherInstructor, learner]) {
      await expect(as(db, user, (run) => run("insert into quiz_questions (quiz_id, prompt, options, correct_option) values ($1, 'x', '{a,b}', 1)", [quiz]))).rejects.toThrow(DENIED);
      await expect(as(db, user, (run) => run("insert into quizzes (module_id) values ($1)", [module_]))).rejects.toThrow(DENIED);
      expect(await as(db, user, (run) => run("update quizzes set pass_mark = 1 where id = $1 returning id", [quiz]))).toEqual([]);
      expect(await as(db, user, (run) => run("delete from quiz_questions where quiz_id = $1 returning id", [quiz]))).toEqual([]);
    }
  });

  it("keeps a published quiz's bank large enough", async () => {
    const quiz = await createQuiz({ per: 5, bank: 5 });
    await expect(as(db, owner, (run) => run("delete from quiz_questions where id = (select id from quiz_questions where quiz_id = $1 limit 1)", [quiz]))).rejects.toThrow(/quiz_needs_questions/);
    await expect(as(db, owner, (run) => run("update quizzes set questions_per_attempt = 6 where id = $1", [quiz]))).rejects.toThrow(/quiz_needs_questions/);
    // Deleting the module still removes everything.
    await as(db, owner, (run) => run("delete from modules where id = (select module_id from quizzes where id = $1)", [quiz]));
  });

  it.each([["one option", "{a}", 1], ["seven options", "{a,b,c,d,e,f,g}", 1], ["an empty option", '{a,""}', 1], ["no such answer", "{a,b}", 3]])(
    "rejects a question with %s", async (_name, options, correct) => {
      const quiz = await createQuiz();
      await expect(as(db, owner, (run) => run("insert into quiz_questions (quiz_id, prompt, options, correct_option) values ($1, 'x', $2::text::text[], $3)", [quiz, options, correct]))).rejects.toThrow(/check constraint/);
    });

  it("hides a draft quiz from everyone but the owner", async () => {
    const quiz = await createQuiz();
    const see = (user: string | null) => as(db, user, (run) => run("select id from quizzes where id = $1", [quiz]));
    expect(await see(null)).toHaveLength(1);
    await as(db, owner, (run) => run("update quizzes set is_published = false where id = $1", [quiz]));
    expect(await see(learner)).toEqual([]);
    expect(await see(owner)).toHaveLength(1);
  });
});

describe("tutor limits", () => {
  const claim = async (user: string) =>
    (await as(db, user, (run) => run<{ r: string }>("select claim_tutor_request($1) as r", [lesson])))[0].r;

  it("refuses anyone who can't study the lesson", async () => {
    for (const user of [outsider, owner]) expect(await claim(user)).toBe("denied");
  });

  it("allows four requests a minute and 25 a day, whatever happens to the chat", async () => {
    for (let n = 0; n < 4; n++) expect(await claim(learner)).toBe("ok");
    await as(db, learner, (run) => run("delete from tutor_messages"));
    expect(await claim(learner)).toBe("limit");
    await db.query("insert into tutor_requests (learner_id, created_at) select $1, now() - interval '2 hours' from generate_series(1, 21)", [learner]);
    await db.query("update tutor_requests set created_at = now() - interval '2 hours'");
    expect(await claim(learner)).toBe("limit");
    await db.query("update tutor_requests set created_at = now() - interval '25 hours'");
    expect(await claim(learner)).toBe("ok");
    await expect(as(db, learner, (run) => run("delete from tutor_requests"))).rejects.toThrow(DENIED);
  });
});
