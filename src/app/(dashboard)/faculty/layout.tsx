import type { ReactNode } from "react";
import AppLayout from "./components/AppLayout";
import { getFacultyProfile } from "./session";

export default async function FacultyLayout({ children }: { children: ReactNode }) {
  const profile = await getFacultyProfile();
  return <AppLayout facultyName={profile.full_name} facultyId={profile.id}>{children}</AppLayout>;
}
