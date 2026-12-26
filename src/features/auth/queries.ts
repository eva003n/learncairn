import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { Role } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type Viewer = { id: string; role: Role; displayName: string };

/** The signed-in user, from a verified token, or null. Runs once per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) return null;
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, role, display_name")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return profile ? { id: profile.id, role: profile.role, displayName: profile.display_name } : null;
});

/** For pages: signed-out users log in first, and the wrong role sees "not found". */
export async function requireRole(role: Role, path: string): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(path)}`);
  if (viewer.role !== role) notFound();
  return viewer;
}
