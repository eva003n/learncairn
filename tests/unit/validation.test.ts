import { describe, expect, it } from "vitest";
import { LOG_IN_FAILED, logInFailure, resetLinkFailure, signUpFailure, TOO_MANY, TRY_AGAIN } from "@/features/auth/auth-errors";
import { signUpSchema } from "@/features/auth/schemas";
import { catalogSchema } from "@/features/catalog/schemas";
import { confirmUploadSchema, lessonSchema, MAX_FILE_BYTES, mimeFromName, uploadSchema } from "@/features/lessons/schemas";
import { courseSchema } from "@/features/studio/schemas";
import { safePath } from "@/lib/safe-path";
import { slugify, withRandomSuffix } from "@/lib/slug";
import { parseVideoUrl } from "@/lib/video";

const ID = "3f0f8c9e-5a52-4a86-9f0e-0f8f5f1f7a11";

describe("video links", () => {
  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10", "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ?si=x", "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"],
    ["https://m.youtube.com/shorts/dQw4w9WgXcQ", "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"],
    ["https://vimeo.com/123456789", "https://player.vimeo.com/video/123456789"],
    ["https://vimeo.com/123456789/abcdef1234", "https://player.vimeo.com/video/123456789?h=abcdef1234"],
    ["https://player.vimeo.com/video/123456789", "https://player.vimeo.com/video/123456789"],
  ])("accepts %s", (url, embed) => expect(parseVideoUrl(url)?.embedUrl).toBe(embed));

  it.each([
    "http://www.youtube.com/watch?v=dQw4w9WgXcQ", "javascript:alert(1)", "https://example.com/watch?v=dQw4w9WgXcQ",
    "https://youtube.com.example.com/watch?v=dQw4w9WgXcQ", "https://youtube.com@example.com/watch?v=dQw4w9WgXcQ",
    "https://www.youtube.com/watch?v=short", "https://vimeo.com/channels", "not a link", "",
  ])("rejects %s", (url) => expect(parseVideoUrl(url)).toBeNull());
});

describe("return paths", () => {
  it.each(["/courses/a?x=1#y", "/studio"])("keeps %s", (path) => expect(safePath(path, "/")).toBe(path));
  it.each(["https://example.com", "//example.com", "/\\example.com", "/\t/example.com", "/.//example.com", "javascript:alert(1)", "", null, ["/a"]])(
    "replaces %s", (path) => expect(safePath(path, "/safe")).toBe("/safe"));
});

describe("slugs", () => {
  const valid = /^[a-z0-9]+(-[a-z0-9]+)*$/;
  it.each([["Git Without the Panic", "git-without-the-panic"], ["  Tomás's Café!  ", "tomass-cafe"], ["日本語", ""]])(
    "%s", (title, slug) => expect(slugify(title)).toBe(slug));
  it("always fits the database rule", () => {
    expect(slugify("a ".repeat(100))).toMatch(valid);
    expect(withRandomSuffix("")).toMatch(valid);
  });
});

describe("files", () => {
  const file = (fileName: string, size = 10) => uploadSchema.safeParse({ lessonId: ID, fileName, size }).success;
  it("accepts the allowed types up to 10 MB", () => {
    for (const name of ["a.pdf", "a.ZIP", "a.txt", "a.csv", "a.png", "a.jpg", "a.jpeg"]) expect(file(name)).toBe(true);
    expect(file("a.pdf", MAX_FILE_BYTES)).toBe(true);
  });
  it("rejects other types, empty files and large files", () => {
    for (const name of ["a.psd", "a.pdf.exe", "a.svg", "a.html", "pdf", "a.constructor"]) expect(file(name)).toBe(false);
    expect(file("a.pdf", MAX_FILE_BYTES + 1)).toBe(false);
    expect(file("a.pdf", 0)).toBe(false);
  });
  it("uses one type for each extension", () => expect(mimeFromName("Data.CSV")).toBe("text/csv"));
  it("rejects a path in another lesson", () => {
    const path = `${ID.replace("3", "4")}/${ID}`;
    expect(confirmUploadSchema.safeParse({ lessonId: ID, fileName: "a.pdf", path }).success).toBe(false);
    expect(confirmUploadSchema.safeParse({ lessonId: ID, fileName: "a.pdf", path: `${ID}/${ID}` }).success).toBe(true);
  });
});

describe("sign-in messages don't reveal accounts", () => {
  it("hides every sign-up result that depends on the account", () => {
    for (const code of ["user_already_exists", "email_exists", "over_email_send_rate_limit", "email_address_not_authorized", "unexpected_failure"]) {
      expect(signUpFailure({ code, status: 422 })).toBeNull();
    }
    expect(signUpFailure({ code: "over_request_rate_limit", status: 429 })?.message).toBe(TOO_MANY);
    expect(signUpFailure({ code: "weak_password", status: 422 })?.fieldErrors?.password).toBeTruthy();
    expect(signUpFailure({ status: 0 })?.message).toBe(TRY_AGAIN);
  });
  it("gives one answer for a wrong password, an unknown email and an unconfirmed email", () => {
    const answers = ["invalid_credentials", "email_not_confirmed", "user_banned"].map((code) => logInFailure({ code, status: 400 }).message);
    expect(new Set(answers)).toEqual(new Set([LOG_IN_FAILED]));
  });
  it("hides reset errors that only existing accounts can cause", () => {
    expect(resetLinkFailure({ code: "over_email_send_rate_limit", status: 429 })).toBeNull();
    expect(resetLinkFailure({ code: "unexpected_failure", status: 500 })).toBeNull();
    expect(resetLinkFailure({ code: "over_request_rate_limit", status: 429 })?.message).toBe(TOO_MANY);
  });
});

describe("forms", () => {
  const person = { role: "learner", displayName: "Sam", email: "sam@example.com", password: "12345678" };
  it("checks sign up", () => {
    expect(signUpSchema.safeParse(person).success).toBe(true);
    for (const change of [{ role: "admin" }, { displayName: " " }, { email: "sam@" }, { password: "1234" }, { password: "é".repeat(40) }]) {
      expect(signUpSchema.safeParse({ ...person, ...change }).success).toBe(false);
    }
  });
  it("drops fields that instructors can't set", () => {
    const course = { title: "Course", summary: "S", description: "", category_slug: "data", level: "beginner" };
    expect(courseSchema.parse({ ...course, enrollment_count: 99, instructor_id: ID })).toEqual(course);
    expect(courseSchema.safeParse({ ...course, title: "Ch" }).success).toBe(false);
  });
  it("counts a line break once in lesson text", () => {
    const lesson = { lessonId: ID, title: "L", videoUrl: "", body: "\r\n".repeat(100_000) };
    expect(lessonSchema.safeParse(lesson).success).toBe(true);
    expect(lessonSchema.safeParse({ ...lesson, body: "a".repeat(100_001) }).success).toBe(false);
  });
  it("ignores unusable catalog filters", () => {
    expect(catalogSchema.parse({ q: ["sql", "x"], level: "expert", category: "a'b" })).toEqual({ q: "sql", category: "", level: "" });
    expect(catalogSchema.parse({})).toEqual({ q: "", category: "", level: "" });
  });
});
