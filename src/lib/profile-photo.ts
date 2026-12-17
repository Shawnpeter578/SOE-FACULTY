export const PROFILE_PHOTO_BUCKET = "profile-photos";
export { IMAGE_LIMIT as PROFILE_PHOTO_LIMIT, IMAGE_ACCEPT as PROFILE_PHOTO_ACCEPT, imageContentType as profilePhotoContentType } from "@/lib/validation/image";

export function profilePhotoPath(profileId: string) {
  return `${profileId}/avatar`;
}
