import { SIGNATURE_GRID_MAX, type SignatureStroke } from "@/lib/profile-signature";
import { imageContentType } from "@/lib/validation/image";

export async function readSignaturePhoto(file: File) {
  const maxBytes = 10 * 1024 * 1024;
  if (file.size > maxBytes) throw new Error("Choose a photo up to 10 MB.");
  if (!await imageContentType(file, maxBytes)) throw new Error("Choose a JPG, PNG or WebP photo.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx || !canvas.width || !canvas.height) throw new Error();
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  } catch {
    throw new Error("Couldn’t open this photo. Try another image.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Compare each pixel with the surrounding paper to allow for uneven lighting.
export function inkContrast({ width, height, data }: ImageData) {
  const stride = width + 1;
  const sums = new Uint32Array(stride * (height + 1));
  const gray = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      gray[i] = (data[4 * i] * 3 + data[4 * i + 1] * 6 + data[4 * i + 2]) / 10;
      row += gray[i];
      sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1] + row;
    }
  }
  const radius = Math.max(12, Math.round(Math.max(width, height) / 28));
  for (let y = 0; y < height; y++) {
    const top = Math.max(y - radius, 0);
    const bottom = Math.min(y + radius + 1, height);
    for (let x = 0; x < width; x++) {
      const left = Math.max(x - radius, 0);
      const right = Math.min(x + radius + 1, width);
      const sum = sums[bottom * stride + right] - sums[bottom * stride + left]
        - sums[top * stride + right] + sums[top * stride + left];
      const i = y * width + x;
      gray[i] = Math.max(0, sum / ((bottom - top) * (right - left)) - gray[i]);
    }
  }
  return { width, height, contrast: gray };
}

// Encode ink as short horizontal pen strokes in the existing 10:3 signing area.
// Each stroke uses at most 16 characters, including its separator.
export function traceSignature(photo: ReturnType<typeof inkContrast>, threshold: number, rotation: number) {
  const { width, height, contrast } = photo;
  const ink: number[] = [];
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      if (contrast[i] < threshold) continue;
      let neighbors = 0;
      for (let j = -1; j <= 1; j++) {
        for (let k = -1; k <= 1; k++) {
          if (contrast[i + j * width + k] >= threshold) neighbors++;
        }
      }
      if (neighbors < 3) continue;
      const px = rotation === 0 ? x : rotation === 1 ? -y : rotation === 2 ? -x : y;
      const py = rotation === 0 ? y : rotation === 1 ? x : rotation === 2 ? -y : -x;
      left = Math.min(left, px);
      right = Math.max(right, px);
      top = Math.min(top, py);
      bottom = Math.max(bottom, py);
      ink.push(px, py);
      if (ink.length > 500000) return null;
    }
  }
  if (ink.length < 60 || right - left < 10 || bottom - top < 3) return null;
  const scale = Math.min(740 / (right - left + 1), 206 / (bottom - top + 1));
  const cx = (left + right) / 2;
  const cy = (top + bottom) / 2;
  // Use the finest spacing that fits both the pen width and the saved-mark limit.
  for (const spacing of [1.5, 2, 2.5, 3, 3.5]) {
    const cols = Math.ceil(800 / spacing);
    const rows = Math.ceil(240 / spacing);
    const mask = new Uint8Array(cols * rows);
    for (let i = 0; i < ink.length; i += 2) {
      // Cover a full source pixel when enlarging a small photo.
      const x = (400 + (ink[i] - cx - 0.5) * scale) / spacing;
      const y = (120 + (ink[i + 1] - cy - 0.5) * scale) / spacing;
      const span = scale / spacing;
      const start = Math.round(x);
      const end = Math.max(start + 1, Math.round(x + span));
      const last = Math.max(Math.round(y) + 1, Math.round(y + span));
      for (let row = Math.round(y); row < last; row++) {
        mask.fill(1, row * cols + start, row * cols + end);
      }
    }
    const strokes: SignatureStroke[] = [];
    for (let y = 0; y < rows && strokes.length <= 1000; y++) {
      for (let x = 0; x < cols; x++) {
        if (!mask[y * cols + x]) continue;
        const start = x;
        while (x + 1 < cols && mask[y * cols + x + 1]) x++;
        const py = Math.round(y * spacing * SIGNATURE_GRID_MAX / 240);
        const x1 = Math.round(start * spacing * SIGNATURE_GRID_MAX / 800);
        const x2 = Math.round(x * spacing * SIGNATURE_GRID_MAX / 800);
        strokes.push([[x1, py], [Math.max(x1 + 1, x2), py]]);
      }
    }
    if (strokes.length <= 1000) return strokes;
  }
  return null;
}
