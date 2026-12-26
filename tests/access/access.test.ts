import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { as, createDatabase, createUser } from "../support/database";

// Covers the acceptance tests in docs/PRD.md section 8 at the database level.
// These run the real migrations in an in-memory Postgres with stand-ins for
// Supabase's auth and storage schemas. They don't replace live checks.

const DENIED = /permission denied|row-level security/;

let db: PGlite;
let instructorA: string, instructorB: string, learner: string, outsider: string;
let course: string, module_: string, lesson: string;
let draftCourse: string, draftModule: string, draftLesson: string;

async function createCourse(owner: string, slug: string) {
  return as(db, owner, async (run) => {
    const [c] = await run<{ id: string }>(
      `insert into courses (title, slug, summary, description, category_slug, level)
       values ('A course', $1, 'Summary', '', 'data', 'beginner') returning id`, [slug]);
    const [m] = await run<{ id: string }>(
      "insert into modules (course_id, title) values ($1, 'Module') returning id", [c.id]);
    const [l] = await run<{ id: string }>(
      "insert into lessons (module_id, title) values ($1, 'Lesson') returning id", [m.id]);
    await run("update lesson_contents set body_markdown = 'Secret', video_url = 'https://vimeo.com/1' where lesson_id = $1", [l.id]);
    await run(`insert into lesson_resources (lesson_id, storage_path, file_name, mime_type, size_bytes)
      values ($1::uuid, $2, 'notes.pdf', 'application/pdf', 10)`, [l.id, `${l.id}/file`]);
    await run("insert into storage.objects (bucket_id, name) values ('lesson-resources', $1)", [`${l.id}/file`]);
    return [c.id, m.id, l.id] as const;
  });
}

const setPublished = (table: "courses" | "modules" | "lessons", id: string, value: boolean) =>
  db.query(`update ${table} set is_published = $2 where id = $1`, [id, value]);

const enroll = (user: string | null, courseId: string) =>
  as(db, user, (run) => run("insert into enrollments (course_id) values ($1) on conflict (learner_id, course_id) do nothing", [courseId]));

const countOf = async (courseId: string) =>
  (await db.query<{ enrollment_count: number }>("select enrollment_count from courses where id = $1", [courseId])).rows[0].enrollment_count;

async function lockedRows(user: string, lessonId: string) {
  return as(db, user, async (run) => ({
    contents: (await run("select * from lesson_contents where lesson_id = $1", [lessonId])).length,
    resources: (await run("select * from lesson_resources where lesson_id = $1", [lessonId])).length,
    files: (await run("select * from storage.objects where name like $1", [`${lessonId}/%`])).length,
  }));
}
const NOTHING = { contents: 0, resources: 0, files: 0 };
const EVERYTHING = { contents: 1, resources: 1, files: 1 };

beforeAll(async () => {
  db = await createDatabase();
  instructorA = await createUser(db, "a@example.com", { role: "instructor", display_name: "A" });
  instructorB = await createUser(db, "b@example.com", { role: "instructor", display_name: "B" });
  learner = await createUser(db, "l@example.com", { role: "learner", display_name: "L" });
  outsider = await createUser(db, "o@example.com", { role: "learner", display_name: "O" });
  [course, module_, lesson] = await createCourse(instructorA, "published-course");
  await setPublished("courses", course, true);
  await setPublished("modules", module_, true);
  await setPublished("lessons", lesson, true);
  [draftCourse, draftModule, draftLesson] = await createCourse(instructorA, "draft-course");
  // Published pieces inside a draft course must still be hidden.
  await setPublished("modules", draftModule, true);
  await setPublished("lessons", draftLesson, true);
  await enroll(learner, course);
}, 60_000);

describe("cross-instructor edits (S8)", () => {
  it.each([
    ["course", () => ["update courses set title = 'Hacked' where id = $1 returning id", course]],
    ["module", () => ["update modules set title = 'Hacked' where id = $1 returning id", module_]],
    ["lesson", () => ["update lessons set title = 'Hacked' where id = $1 returning id", lesson]],
    ["content", () => ["update lesson_contents set body_markdown = 'Hacked' where lesson_id = $1 returning lesson_id", lesson]],
    ["draft course deletion", () => ["delete from courses where id = $1 returning id", draftCourse]],
    ["module deletion", () => ["delete from modules where id = $1 returning id", module_]],
    ["lesson deletion", () => ["delete from lessons where id = $1 returning id", lesson]],
    ["resource deletion", () => ["delete from lesson_resources where lesson_id = $1 returning id", lesson]],
    ["file deletion", () => ["delete from storage.objects where name = $1 || '/file' returning id", lesson]],
  ])("changes nothing: %s", async (_name, statement) => {
    const [sql, id] = statement();
    expect(await as(db, instructorB, (run) => run(sql, [id]))).toEqual([]);
  });

  it.each([
    ["a module", () => ["insert into modules (course_id, title) values ($1, 'x')", course]],
    ["a lesson", () => ["insert into lessons (module_id, title) values ($1, 'x')", module_]],
    ["a file", () => ["insert into storage.objects (bucket_id, name) values ('lesson-resources', $1 || '/x')", lesson]],
    ["a resource", () => ["insert into lesson_resources (lesson_id, storage_path, file_name, mime_type, size_bytes) values ($1::uuid, $1::text || '/x', 'x', 'text/plain', 1)", lesson]],
  ])("rejects adding %s", async (_name, statement) => {
    const [sql, id] = statement();
    await expect(as(db, instructorB, (run) => run(sql, [id]))).rejects.toThrow(DENIED);
  });

  it("rejects reordering", async () => {
    await expect(as(db, instructorB, (run) => run("select reorder_modules($1, $2)", [course, [module_]]))).rejects.toThrow(/exactly once/);
    await expect(as(db, instructorB, (run) => run("select reorder_lessons($1, $2)", [module_, [lesson]]))).rejects.toThrow(/exactly once/);
  });

  it("does not let anyone hand a course to another instructor or fake a count", async () => {
    await expect(as(db, instructorA, (run) => run("update courses set instructor_id = $2 where id = $1", [course, instructorB]))).rejects.toThrow(DENIED);
    await expect(as(db, instructorA, (run) => run("update courses set enrollment_count = 999 where id = $1", [course]))).rejects.toThrow(DENIED);
  });

  it("still lets the owner edit", async () => {
    expect(await as(db, instructorA, (run) => run("update courses set title = 'A course' where id = $1 returning id", [course]))).toHaveLength(1);
  });
});

describe("locked lessons (C5, E6)", () => {
  it("shows an unenrolled learner the title but nothing else", async () => {
    expect(await as(db, outsider, (run) => run("select title from lessons where id = $1", [lesson]))).toHaveLength(1);
    expect(await lockedRows(outsider, lesson)).toEqual(NOTHING);
  });

  it("shows another instructor nothing", async () => {
    expect(await lockedRows(instructorB, lesson)).toEqual(NOTHING);
  });

  it.each(["lesson_contents", "lesson_resources", "enrollments"])("refuses visitors on %s", async (table) => {
    await expect(as(db, null, (run) => run(`select * from ${table}`))).rejects.toThrow(DENIED);
  });

  it("returns no files to visitors", async () => {
    expect(await as(db, null, (run) => run("select * from storage.objects"))).toEqual([]);
  });

  it("opens for an enrolled learner and the owner", async () => {
    expect(await lockedRows(learner, lesson)).toEqual(EVERYTHING);
    expect(await lockedRows(instructorA, lesson)).toEqual(EVERYTHING);
  });

  it("locks again when the lesson, module or course is unpublished (E4)", async () => {
    for (const [table, id] of [["lessons", lesson], ["modules", module_], ["courses", course]] as const) {
      await setPublished(table, id, false);
      expect(await lockedRows(learner, lesson)).toEqual(NOTHING);
      await setPublished(table, id, true);
    }
    expect(await lockedRows(learner, lesson)).toEqual(EVERYTHING);
  });

  it("hides an unpublished course from an enrolled learner but keeps the enrollment (E4)", async () => {
    await setPublished("courses", course, false);
    const active = await as(db, learner, (run) => run("select c.id from enrollments e join courses c on c.id = e.course_id"));
    const kept = await as(db, learner, (run) => run("select * from enrollments"));
    await setPublished("courses", course, true);
    expect(active).toEqual([]);
    expect(kept).toHaveLength(1);
  });
});

describe("draft visibility (C1)", () => {
  it.each([["visitor", () => null], ["learner", () => learner], ["other instructor", () => instructorB]])(
    "hides drafts from a %s", async (_name, user) => {
      await as(db, user(), async (run) => {
        expect(await run("select * from courses where id = $1", [draftCourse])).toEqual([]);
        expect(await run("select * from modules where course_id = $1", [draftCourse])).toEqual([]);
        expect(await run("select * from lessons where module_id = $1", [draftModule])).toEqual([]);
      });
    });

  it("shows the owner their draft", async () => {
    expect(await as(db, instructorA, (run) => run("select * from courses where id = $1", [draftCourse]))).toHaveLength(1);
  });
});

describe("enrollment (E1 to E3)", () => {
  it("ignores a repeated enrollment", async () => {
    const before = await countOf(course);
    await enroll(learner, course);
    expect(await countOf(course)).toBe(before);
    await expect(as(db, learner, (run) => run("insert into enrollments (course_id) values ($1)", [course]))).rejects.toThrow(/duplicate key/);
  });

  it("raises the count by one for a new learner", async () => {
    const before = await countOf(course);
    const late = await createUser(db, "late@example.com", { role: "learner" });
    await enroll(late, course);
    expect(await countOf(course)).toBe(before + 1);
  });

  it("rejects drafts, instructors and visitors", async () => {
    await expect(enroll(learner, draftCourse)).rejects.toThrow(DENIED);
    await expect(enroll(instructorA, draftCourse)).rejects.toThrow(DENIED);
    await expect(enroll(instructorB, course)).rejects.toThrow(DENIED);
    await expect(enroll(null, course)).rejects.toThrow(DENIED);
  });

  it("rejects enrolling someone else", async () => {
    await expect(as(db, outsider, (run) => run("insert into enrollments (learner_id, course_id) values ($1, $2)", [learner, course]))).rejects.toThrow(DENIED);
  });

  it("does not show instructors who enrolled", async () => {
    expect(await as(db, instructorA, (run) => run("select * from enrollments"))).toEqual([]);
  });

  it("protects courses with enrollments from deletion", async () => {
    await setPublished("courses", course, false);
    await expect(as(db, instructorA, (run) => run("delete from courses where id = $1", [course]))).rejects.toThrow(/foreign key/);
    await setPublished("courses", course, true);
    expect(await as(db, instructorA, (run) => run("delete from courses where id = $1 returning id", [course]))).toEqual([]);
  });
});

describe("roles (A3)", () => {
  it("rejects changing a role", async () => {
    await expect(as(db, learner, (run) => run("update profiles set role = 'instructor' where id = $1", [learner]))).rejects.toThrow(DENIED);
    await expect(as(db, learner, (run) => run("insert into instructors (id) values ($1)", [learner]))).rejects.toThrow(DENIED);
  });

  it("does not let a learner create a course", async () => {
    await expect(createCourse(learner, "by-a-learner")).rejects.toThrow(/row-level security|foreign key/);
  });

  it("treats an unknown signup role as a learner", async () => {
    const id = await createUser(db, "admin@example.com", { role: "admin" });
    const { rows } = await db.query("select role, display_name from profiles where id = $1", [id]);
    expect(rows).toEqual([{ role: "learner", display_name: "New member" }]);
  });

  it("keeps learner profiles private and instructor profiles public", async () => {
    const seen = await as(db, null, (run) => run<{ role: string }>("select role from profiles"));
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((p) => p.role === "instructor")).toBe(true);
  });

  it("does not let one instructor edit another's profile", async () => {
    expect(await as(db, instructorB, (run) => run("update instructors set bio = 'x' where id = $1 returning id", [instructorA]))).toEqual([]);
  });
});

describe("reordering (S3)", () => {
  it("saves a full order and rejects a partial one", async () => {
    const [c] = await createCourse(instructorA, "ordered");
    await as(db, instructorA, async (run) => {
      await run("insert into modules (course_id, title) values ($1, 'Second')", [c]);
      const ids = (await run<{ id: string }>("select id from modules where course_id = $1 order by position", [c])).map((m) => m.id);
      await run("select reorder_modules($1, $2)", [c, [ids[1], ids[0]]]);
      const after = (await run<{ id: string }>("select id from modules where course_id = $1 order by position", [c])).map((m) => m.id);
      expect(after).toEqual([ids[1], ids[0]]);
    });
    await expect(as(db, instructorA, async (run) => {
      const [m] = await run<{ id: string }>("select id from modules where course_id = $1", [c]);
      await run("select reorder_modules($1, $2)", [c, [m.id]]);
    })).rejects.toThrow(/exactly once|duplicate key/);
  });
});
