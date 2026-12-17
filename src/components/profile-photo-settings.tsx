"use client";

import { useActionState, useContext, useRef } from "react";
import { updateProfilePhoto } from "@/app/(dashboard)/profile-photo-actions";
import { PROFILE_PHOTO_ACCEPT } from "@/lib/profile-photo";
import { ProfilePhotoContext } from "./profile-avatar";
import { ProfileFormMessage, profilePrimaryButtonClass, profileSecondaryButtonClass } from "./profile-form-controls";

export default function ProfilePhotoSettings() {
  const photo = useContext(ProfilePhotoContext);
  const input = useRef<HTMLInputElement>(null);
  const [state, submit, pending] = useActionState(async (previous: { success: boolean; message: string }, data: FormData) => {
    const result = await updateProfilePhoto(previous, data);
    if (result.success && input.current) input.current.value = "";
    return result;
  }, { success: false, message: "" });

  return (
    <section className="border-b border-brand-border pb-5">
      <h3 className="text-lg font-bold tracking-tight text-brand-primary">Profile photo</h3>
      <p id="profile-photo-formats" className="mt-1 text-sm text-text-secondary">JPG, PNG or WebP up to 3 MB.</p>
      <form action={submit} className="mt-3 flex flex-wrap items-center gap-2" aria-busy={pending}>
        <input ref={input} type="file" name="photo" accept={PROFILE_PHOTO_ACCEPT} aria-label="Choose a profile photo" aria-describedby="profile-photo-formats" disabled={pending} className="min-w-0 max-w-full text-sm text-text-secondary file:mr-2 file:rounded-lg file:border file:border-brand-border file:bg-brand-surface file:px-3 file:py-2.5 file:font-semibold file:text-brand-primary" />
        <button type="submit" name="action" value="upload" disabled={pending} className={profilePrimaryButtonClass}>{pending ? "Updating…" : photo ? "Replace photo" : "Upload photo"}</button>
      </form>
      {photo && <form action={submit} className="mt-1">
        <input type="hidden" name="action" value="remove" />
        <button type="submit" disabled={pending} className={`${profileSecondaryButtonClass} text-red-700`}>Remove photo</button>
      </form>}
      <ProfileFormMessage state={state} />
    </section>
  );
}
