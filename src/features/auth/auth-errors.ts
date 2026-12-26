import { failure, type FormState } from "@/lib/form-state";

// Nothing here may show whether an email has an account. Anything that could
// depend on the account gets the same answer as success, and is only logged.

type AuthFailure = { code?: string; status?: number };

export const TRY_AGAIN = "Something went wrong. Try again.";
export const TOO_MANY = "Too many attempts. Wait a few minutes, then try again.";
export const LOG_IN_FAILED =
  "That email and password don't match an account. Check both and try again. If you've just signed up, confirm your email first.";

/** Problems that happen before Supabase looks at the account. */
function sharedFailure({ code, status }: AuthFailure): FormState | null {
  // Counted per device. The email limit isn't, and is only reached when an email is sent.
  if (code === "over_request_rate_limit") return failure(TOO_MANY);
  // Supabase can't be reached.
  if (!status || status === 502 || status === 503) return failure(TRY_AGAIN);
  return null;
}

/** What to show when signing up fails, or null to answer as if it worked. */
export function signUpFailure(error: AuthFailure): FormState | null {
  switch (error.code) {
    case "weak_password":
      return { status: "error", fieldErrors: { password: "Choose a password that's harder to guess." } };
    case "email_address_invalid":
      return { status: "error", fieldErrors: { email: "Use a different email address." } };
    case "signup_disabled":
    case "email_provider_disabled":
      return failure(TRY_AGAIN);
    default:
      return sharedFailure(error);
  }
}

/** An unconfirmed email gets the same answer as a wrong password. */
export function logInFailure({ code, status }: AuthFailure): FormState {
  if (status === 429 || code === "over_request_rate_limit") return failure(TOO_MANY);
  return failure(status && status < 500 ? LOG_IN_FAILED : TRY_AGAIN);
}

/** What to show when asking for a reset link fails, or null to answer as if it worked. */
export const resetLinkFailure = sharedFailure;
