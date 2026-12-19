import { getFacultyProfile } from "../session";
import { createClient } from "@/lib/supabase/server";
import MyEvents from "./my-events";
import { loadFacultyRequests } from "./queries";

export default async function FacultyEventsPage() {
  const profile = await getFacultyProfile();
  const supabase = await createClient();
  const requests = await loadFacultyRequests(supabase, profile.id);

  return <MyEvents requests={requests} />;
}
