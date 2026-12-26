import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { safePath } from "@/lib/safe-path";
import { createClient } from "@/lib/supabase/server";

/**
 * Where links in Supabase emails arrive. The default email templates send a
 * code that works in the browser that asked for it. Templates that use a token
 * hash work in any browser.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = safePath(params.get("next"), "/courses");
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  const supabase = await createClient();

  let confirmed = false;
  if (code) {
    confirmed = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && (type === "recovery" || type === "email")) {
    confirmed = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  }
  const failed = next === "/reset-password" ? "/reset-password?expired=1" : `/login?link=1&next=${encodeURIComponent(next)}`;
  redirect(confirmed ? next : failed);
}
