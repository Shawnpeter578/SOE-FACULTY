"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/guard";
import { createClient } from "@/lib/supabase/server";
import { SCREENSHOT_BUCKET, validateScreenshots } from "@/lib/support-screenshots";

const reportSchema = z.object({
  id: z.uuid(),
  category: z.enum(["App issue", "Complaint", "Other"]),
  subject: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(4000),
  path: z.string().max(500).regex(/^\/(faculty|dean)(\/[^?#]*)?$/),
});

export async function submitReport(form: FormData) {
  const profile = await requireRole(["FACULTY", "DEAN"]);
  const parsed = reportSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Please enter a subject and describe the problem." };
  const { id, category, subject, description, path } = parsed.data;
  const files = form.getAll("screenshots");
  if (!files.every((file) => file instanceof File)) return { error: "Choose valid screenshots." };
  const { images, error: validationError } = await validateScreenshots(files);
  if (!images) return { error: validationError };
  const supabase = await createClient();
  const args = {
    p_id: id, p_category: category, p_subject: subject, p_description: description, p_page_path: path,
  };
  const paths: string[] = [];
  let attached = false;
  try {
    for (const { file, contentType } of images) {
      const key = `${profile.id}/${id}/${crypto.randomUUID()}.${contentType.split("/")[1]}`;
      const { error } = await supabase.storage.from(SCREENSHOT_BUCKET).upload(key, await file.arrayBuffer(), { contentType });
      if (error) return { error: "Screenshot upload failed. Retry or remove the image." };
      paths.push(key);
    }
    const { data, error } = paths.length
      ? await supabase.rpc("submit_report_with_screenshots", { ...args, p_paths: paths })
      : await supabase.rpc("submit_support_ticket", args);
    if (error || (paths.length ? typeof data !== "boolean" : data !== id)) {
      return { error: "We couldn’t submit your report. Please try again." };
    }
    attached = data === true;
  } finally {
    if (!attached && paths.length) await supabase.storage.from(SCREENSHOT_BUCKET).remove(paths);
  }
  revalidatePath("/admin");
  return { receipt: id.slice(0, 8).toUpperCase() };
}

const ticketStatus = z.enum(["Open", "In progress", "Resolved"]);

export async function sendSupportReply(form: FormData) {
  await requireRole(["ADMIN", "FACULTY", "DEAN"]);
  const parsed = z.object({
    ticket: z.uuid(), id: z.uuid(), body: z.string().trim().min(1).max(4000),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return "Write a reply of up to 4,000 characters.";
  const { ticket, id, body } = parsed.data;
  const db = await createClient();
  const { data, error } = await db.rpc("reply_to_support_ticket", { p_ticket: ticket, p_id: id, p_body: body });
  if (error || data !== id) return "Couldn’t send your reply. Check the conversation and try again.";
  revalidatePath("/admin");
  return "";
}

export async function updateTicket(_previous: string, form: FormData) {
  await requireRole(["ADMIN"]);
  const parsed = z.object({ id: z.uuid(), status: ticketStatus, previous: ticketStatus }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return "Choose a valid status.";
  const { id, status, previous } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.from("support_tickets").update({ status })
    .eq("id", id).eq("status", previous).select("id").maybeSingle();
  if (error || !data) return "Unable to save. Refresh to check the latest status.";
  revalidatePath("/admin");
  return "";
}
