"use server";

import { refresh } from "next/cache";
import { requireRole } from "@/lib/auth/guard";
import { PROFILE_PHOTO_BUCKET, profilePhotoContentType, profilePhotoPath } from "@/lib/profile-photo";
import { createClient } from "@/lib/supabase/server";
import type { PreferencesState } from "./profile-preferences-actions";

export async function updateProfilePhoto(_previous: PreferencesState, formData: FormData): Promise<PreferencesState> {
  const profile = await requireRole(["FACULTY", "DEAN"]);
  const supabase = await createClient();
  const photos = supabase.storage.from(PROFILE_PHOTO_BUCKET);
  const path = profilePhotoPath(profile.id);

  if (formData.get("action") === "remove") {
    const { error } = await photos.remove([path]);
    if (error) return { success: false, message: "Could not remove your photo. Try again." };
    refresh();
    return { success: true, message: "Profile photo removed." };
  }

  const file = formData.get("photo");
  const contentType = file instanceof File ? await profilePhotoContentType(file) : null;
  if (!(file instanceof File) || !contentType) {
    return { success: false, message: "Choose a JPG, PNG or WebP image up to 3 MB." };
  }

  const { error } = await photos.upload(path, await file.arrayBuffer(), { contentType, upsert: true, cacheControl: "0" });
  if (error) return {
    success: false,
    message: error.message.toLowerCase().includes("bucket not found")
      ? "Photo uploads require the latest After Five database update."
      : "Could not upload your photo. Try again.",
  };
  refresh();
  return { success: true, message: "Profile photo saved." };
}
