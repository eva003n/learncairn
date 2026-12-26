import { NextResponse } from "next/server";
import { getViewer } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";

const LINK_SECONDS = 60;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const notFound = () => new NextResponse("We can't find that file. It may have been removed.", { status: 404 });

/** Redirects to a short-lived download link. RLS decides who gets one. */
export async function GET(_request: Request, { params }: RouteContext<"/resources/[id]">) {
  const { id } = await params;
  if (!UUID.test(id) || !(await getViewer())) return notFound();

  const supabase = await createClient();
  const { data: resource } = await supabase
    .from("lesson_resources").select("storage_path, file_name").eq("id", id).maybeSingle();
  if (!resource) return notFound();
  const { data, error } = await supabase.storage
    .from("lesson-resources")
    .createSignedUrl(resource.storage_path, LINK_SECONDS, { download: resource.file_name });
  if (error) {
    console.error("download", error);
    return notFound();
  }
  return NextResponse.redirect(data.signedUrl, { status: 303, headers: { "Cache-Control": "private, no-store" } });
}
