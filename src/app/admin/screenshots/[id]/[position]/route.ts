import { z } from "zod";
import { requireRole } from "@/lib/auth/guard";
import { SCREENSHOT_BUCKET } from "@/lib/support-screenshots";
import { createClient } from "@/lib/supabase/server";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(_request: Request, { params }: RouteContext<"/admin/screenshots/[id]/[position]">) {
  await requireRole(["ADMIN"]);
  const { id, position } = await params;
  if (!z.uuid().safeParse(id).success || !/^[1-3]$/.test(position)) {
    return new Response(null, { status: 404, headers });
  }
  const supabase = await createClient();
  const { data: image, error } = await supabase.from("support_screenshots")
    .select("path").eq("ticket_id", id).eq("position", Number(position)).maybeSingle();
  if (error || !image) return new Response("Screenshot unavailable.", { status: error ? 502 : 404, headers });
  const { data } = await supabase.storage.from(SCREENSHOT_BUCKET).createSignedUrl(image.path, 60);
  if (!data) return new Response("Could not open the screenshot. Try again.", { status: 502, headers });
  return new Response(null, { status: 303, headers: { ...headers, Location: data.signedUrl } });
}
