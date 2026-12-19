import { getFacultyProfile } from "../session";
import RequestForm from "./request-form";

export default async function NewRequestPage() {
  const profile = await getFacultyProfile();
  return (
    <RequestForm profile={{ id: profile.id, fullName: profile.full_name }} />
  );
}
