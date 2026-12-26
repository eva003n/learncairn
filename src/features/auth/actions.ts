"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { failure, invalid, success, type FormState } from "@/lib/form-state";
import { safePath } from "@/lib/safe-path";
import { createClient } from "@/lib/supabase/server";
import { logInFailure, resetLinkFailure, signUpFailure, TRY_AGAIN } from "./auth-errors";
import { forgotPasswordSchema, logInSchema, resetPasswordSchema, signUpSchema } from "./schemas";

/** Next.js has already checked that this origin matches the host. */
async function confirmUrl(next: string) {
  const headerList = await headers();
  const origin = headerList.get("origin") ?? `https://${headerList.get("host")}`;
  return `${origin}/auth/confirm?next=${encodeURIComponent(next)}`;
}

export async function signUp(_state: FormState, data: FormData): Promise<FormState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return invalid(parsed.error);
  const { email, password, role, displayName } = parsed.data;
  const next = safePath(data.get("next"), role === "instructor" ? "/studio" : "/courses");

  const supabase = await createClient();
  const { data: result, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { role, display_name: displayName }, emailRedirectTo: await confirmUrl(next) },
  });
  if (error) {
    if (error.code !== "user_already_exists") console.error("signUp", error);
    // The same answer whether or not the account exists.
    return signUpFailure(error) ?? success();
  }
  // No session: a new account that needs confirming, or an email that already has one.
  if (!result.session) return success();
  revalidatePath("/", "layout");
  redirect(next);
}

export async function logIn(_state: FormState, data: FormData): Promise<FormState> {
  const parsed = logInSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createClient();
  const { data: result, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (!error.status || error.status >= 500) console.error("logIn", error);
    return logInFailure(error);
  }
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", result.user.id).maybeSingle();
  revalidatePath("/", "layout");
  redirect(safePath(data.get("next"), profile?.role === "instructor" ? "/studio" : "/my-learning"));
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/");
}

export async function sendResetLink(_state: FormState, data: FormData): Promise<FormState> {
  const parsed = forgotPasswordSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: await confirmUrl("/reset-password"),
  });
  if (error) {
    console.error("sendResetLink", error);
    const shown = resetLinkFailure(error);
    if (shown) return shown;
  }
  // The same answer whether or not the account exists.
  return success();
}

export async function resetPassword(_state: FormState, data: FormData): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims) redirect("/reset-password?expired=1");
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") {
      return { status: "error", fieldErrors: { password: "Choose a password you haven't used here before." } };
    }
    if (error.code === "weak_password") {
      return { status: "error", fieldErrors: { password: "Choose a password that's harder to guess." } };
    }
    console.error("resetPassword", error);
    return failure(TRY_AGAIN);
  }
  // Ends every session, including any that someone else may have.
  await supabase.auth.signOut({ scope: "global" });
  revalidatePath("/", "layout");
  redirect("/login?reset=1");
}
