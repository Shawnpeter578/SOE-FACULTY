import { imageContentType } from "@/lib/validation/image";

export const SCREENSHOT_BUCKET = "support-screenshots";

export async function validateScreenshots(files: File[]) {
  if (files.length > 3 || files.reduce((sum, file) => sum + file.size, 0) > 4 * 1024 * 1024) {
    return { error: "Attach up to 3 screenshots, totaling 4 MB or less." };
  }
  const images = [];
  for (const file of files) {
    const contentType = await imageContentType(file);
    if (!contentType) return { error: "Choose JPG, PNG or WebP images up to 3 MB each." };
    images.push({ file, contentType });
  }
  return { images };
}
