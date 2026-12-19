import { setTimeout as delay } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";

const dryRun = process.argv.includes("--dry-run");
const required = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"];
if (!dryRun) required.push("EVENTDESK_APP_URL", "RESEND_API_KEY", "EVENTDESK_REMINDER_FROM");
for (const name of required) {
  if (!process.env[name]?.trim()) throw new Error(`Missing environment variable: ${name}`);
}

const database = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const appUrl = dryRun ? null : new URL(process.env.EVENTDESK_APP_URL);
if (appUrl && (appUrl.protocol !== "https:" || appUrl.username || appUrl.password)) {
  throw new Error("EVENTDESK_APP_URL must be the HTTPS address of After Five.");
}

// Leave assignments to Supabase Cron once Brevo is configured.
const { data: brevoReady, error: configError } = await database.rpc("committee_brevo_ready");
if (configError) {
  console.error(`Could not check assignment email configuration (${configError.code}).`);
  process.exitCode = 1;
} else if (!brevoReady || dryRun) {
  await processBatch("due_committee_assignment_emails", "committee assignment emails", sendAssignment);
}
await processBatch("due_committee_upload_reminders", "committee upload reminders", sendReminder);

async function processBatch(rpc, label, send) {
  const { data: rows, error } = await database.rpc(rpc).limit(100);
  if (error) {
    console.error(`Could not load ${label} (${error.code}).`);
    process.exitCode = 1;
    return;
  }
  console.log(`${rows.length} ${label} due in this batch.`);
  if (dryRun) return;

  for (const row of rows) {
    try {
      await send(row);
    } catch (error) {
      console.error(`Could not process ${label}:`, error.message);
      process.exitCode = 1;
    }
    await delay(550);
  }
}

async function sendAssignment({ id }) {
  const { data: current, error: lookupError } = await database.rpc("due_committee_assignment_emails").eq("id", id).maybeSingle();
  if (lookupError) throw new Error(`Could not recheck assignment eligibility (${lookupError.code}).`);
  if (!current) return;

  const { committee_id, email, coordinator_name, event_title, committee_name, responsibilities, lead_name, start_date, end_date, venue } = current;
  const link = new URL(`/committee-reminders/${committee_id}`, appUrl);
  const dates = start_date === end_date ? start_date : `${start_date} to ${end_date}`;
  const text = [
    `Hi ${coordinator_name},`,
    "",
    `${lead_name} added you as co-faculty for the ${committee_name} committee at ${event_title}.`,
    `Event date: ${dates}`,
    ...(venue ? [`Venue: ${venue}`] : []),
    `Your responsibilities: ${responsibilities.trim() || "Ask your event lead in the committee chat for your duties."}`,
    "",
    `Open your committee: ${link}`,
    "Sign in with the faculty account linked to this email if prompted.",
    "",
    "After Five",
  ].join("\n");

  try {
    await sendEmail(email, "You’ve been added to an After Five committee", text, `committee-assignment/${id}`);
  } catch (sendError) {
    const { error } = await database.from("committee_assignment_emails")
      .update({ next_attempt_at: new Date(Date.now() + 30 * 60000).toISOString() })
      .eq("id", id).is("sent_at", null).is("cancelled_at", null);
    if (error) throw new Error(`Could not schedule assignment email retry (${error.code}).`);
    throw sendError;
  }

  const { error } = await database.from("committee_assignment_emails").update({ sent_at: new Date().toISOString() })
    .eq("id", id).is("sent_at", null);
  if (error) throw new Error(`Could not record assignment email delivery (${error.code}).`);
}

async function sendReminder(reminder) {
  const { committee_id, coordinator_id } = reminder;
  const { data: current, error: lookupError } = await database.rpc("due_committee_upload_reminders")
    .eq("committee_id", committee_id).eq("coordinator_id", coordinator_id).maybeSingle();
  if (lookupError) throw new Error(`Could not recheck reminder eligibility (${lookupError.code}).`);
  if (!current) return;

  const { email, coordinator_name, event_title, committee_name, end_date } = current;
  const link = new URL(`/committee-reminders/${committee_id}`, appUrl);
  const text = `Hi ${coordinator_name},\n\nThree days have passed since ${event_title} ended on ${end_date}. Your file for the ${committee_name} committee is still pending. Please upload it in After Five so your event lead can access it.\n\nOpen your committee: ${link}\n\nSign in with your faculty account if prompted.\n\nAfter Five`;
  await sendEmail(email, "After Five reminder to upload your committee file", text, `committee-upload/${committee_id}/${coordinator_id}`);

  const { error } = await database.from("committee_upload_reminders")
    .upsert({ committee_id, coordinator_id }, { onConflict: "committee_id,coordinator_id", ignoreDuplicates: true });
  if (error) throw new Error(`Could not record reminder delivery (${error.code}).`);
}

async function sendEmail(email, subject, text, key) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": key,
    },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      from: process.env.EVENTDESK_REMINDER_FROM,
      to: [email],
      subject,
      text,
    }),
  });
  if (!response.ok) throw new Error(`Email provider returned HTTP ${response.status}.`);

}
