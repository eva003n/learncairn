import { expect, it } from "vitest";
import { as, createDatabase } from "../support/database";

it("loads the seed data with the expected public counts", async () => {
  const db = await createDatabase({ seed: true });
  const rows = await as(db, null, (run) => run(
    `select c.slug, c.enrollment_count as enrolled,
       (select count(*)::int from modules m where m.course_id = c.id) as modules,
       (select count(*)::int from lessons l join modules m on m.id = l.module_id where m.course_id = c.id) as lessons
     from courses c order by c.created_at desc`));
  expect(rows).toEqual([
    { slug: "practical-sql-for-curious-beginners", enrolled: 48, modules: 3, lessons: 10 },
    { slug: "git-without-the-panic", enrolled: 63, modules: 4, lessons: 11 },
    { slug: "type-that-reads-well", enrolled: 31, modules: 3, lessons: 9 },
    { slug: "price-your-freelance-work", enrolled: 12, modules: 2, lessons: 7 },
    { slug: "everyday-spanish-for-complete-beginners", enrolled: 27, modules: 5, lessons: 20 },
    { slug: "designing-accessible-forms", enrolled: 0, modules: 4, lessons: 14 },
  ]);
  const quizzes = await as(db, null, (run) => run(
    "select m.title, q.questions_per_attempt as per from quizzes q join modules m on m.id = q.module_id order by m.position"));
  expect(quizzes).toEqual([{ title: "Ask your first question", per: 5 }, { title: "Summarise what you found", per: 5 }]);
  const { rows: banks } = await db.query("select count(*)::int as n, count(distinct prompt)::int as prompts from quiz_questions group by quiz_id order by n");
  expect(banks).toEqual([{ n: 8, prompts: 8 }, { n: 12, prompts: 12 }]);
}, 60_000);
