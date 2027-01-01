import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite, type Transaction } from "@electric-sql/pglite";

const root = join(__dirname, "../..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

export async function createDatabase({ seed = false } = {}) {
  const db = new PGlite();
  await db.exec(read("tests/support/supabase-standin.sql"));
  for (const file of readdirSync(join(root, "supabase/migrations")).sort()) {
    await db.exec(read(`supabase/migrations/${file}`));
  }
  if (seed) {
    // query, not exec: like the Supabase CLI, it accepts only one statement.
    await db.query(read("supabase/seed.sql"));
    await db.query(read("supabase/seed_part2.sql"));
  }
  return db;
}

export async function createUser(
  db: PGlite,
  email: string,
  metadata: Record<string, string>,
): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    "insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id",
    [email, metadata],
  );
  return rows[0].id;
}

type Run = <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]>;

/** Runs queries the way the Supabase API does: as a role, with the user's token claims. */
export async function as<T>(
  db: PGlite,
  userId: string | null,
  work: (run: Run) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx: Transaction) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [
      userId ? JSON.stringify({ sub: userId, role: "authenticated" }) : "",
    ]);
    await tx.exec(`set local role ${userId ? "authenticated" : "anon"}`);
    return work(async (sql, params) => (await tx.query(sql, params)).rows as never);
  }) as Promise<T>;
}
