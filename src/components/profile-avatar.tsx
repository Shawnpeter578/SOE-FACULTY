"use client";

import Image from "next/image";
import { createContext, useContext, useState, type ReactNode } from "react";

export const ProfilePhotoContext = createContext<string | null>(null);

export function ProfilePhotoProvider({ photo, children }: { photo: string | null; children: ReactNode }) {
  return <ProfilePhotoContext.Provider value={photo}>{children}</ProfilePhotoContext.Provider>;
}

export function ProfileAvatar({ initials, className }: { initials: string; className: string }) {
  const photo = useContext(ProfilePhotoContext);
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  return (
    <span aria-hidden="true" className={`relative grid shrink-0 place-items-center overflow-hidden ${className}`}>
      {photo && failedPhoto !== photo
        ? <Image src={photo} alt="" fill unoptimized className="object-cover" onError={() => setFailedPhoto(photo)} />
        : initials}
    </span>
  );
}
