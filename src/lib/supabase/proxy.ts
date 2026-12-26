import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "./env";

const SIGNED_IN_ONLY = /^\/(my-learning|studio)(\/|$)/;
const SIGNED_OUT_ONLY = /^\/(login|signup)$/;

/** Refreshes the session cookie and redirects early. Pages and RLS still check access. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const { pathname, search } = request.nextUrl;

  const redirectTo = (target: URL) => {
    const redirect = NextResponse.redirect(target);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  };

  if (!signedIn && SIGNED_IN_ONLY.test(pathname)) {
    const target = new URL("/login", request.url);
    target.searchParams.set("next", pathname + search);
    return redirectTo(target);
  }
  // Only redirect page views, so a form posted from a stale tab still gets an answer.
  if (signedIn && SIGNED_OUT_ONLY.test(pathname) && request.method === "GET") {
    return redirectTo(new URL("/courses", request.url));
  }
  return response;
}
