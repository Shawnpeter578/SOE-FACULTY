import { redirect } from "next/navigation";
import { ProfilePhotoProvider } from "@/components/profile-avatar";
import { PROFILE_PHOTO_BUCKET, profilePhotoPath } from "@/lib/profile-photo";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.getClaims();

  if (error || typeof data?.claims?.sub !== "string") {
    redirect("/login");
  }

  const { data: photo } = await supabase.storage.from(PROFILE_PHOTO_BUCKET)
    .createSignedUrl(profilePhotoPath(data.claims.sub), 3600);

  return <ProfilePhotoProvider photo={photo?.signedUrl ?? null}>{children}</ProfilePhotoProvider>;
}
