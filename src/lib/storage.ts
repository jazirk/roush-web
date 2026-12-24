import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const BUCKET = process.env.SUPABASE_BUCKET || "media";
const MAX_BYTES = 8 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/svg+xml": "svg",
};

export class UploadError extends Error {}

export const LOCAL_UPLOADS = path.join(process.cwd(), ".data", "uploads");

function supabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}

/**
 * Saves an uploaded image and returns its public URL.
 * - With Supabase configured: stored in the public "media" bucket.
 * - Locally without Supabase: written to ./.data/uploads and served by
 *   app/uploads/[...path]/route.ts (local development only).
 */
export async function uploadImage(file: File, folder: "products" | "banners" | "brands"): Promise<string> {
  const ext = TYPES[file.type];
  if (!ext) throw new UploadError("Use a JPG, PNG, WebP, AVIF or SVG image.");
  if (file.size > MAX_BYTES) throw new UploadError("Images must be 8 MB or smaller.");
  let bytes: Buffer = Buffer.from(await file.arrayBuffer());
  let contentType = file.type;
  let finalExt = ext;
  if (folder === "products" && file.type !== "image/svg+xml") {
    ({ bytes, contentType, ext: finalExt } = await tidyProductPhoto(bytes, file.type, ext));
  }
  const name = `${folder}/${new Date().toISOString().slice(0, 10)}-${randomUUID().slice(0, 8)}.${finalExt}`;

  const client = supabase();
  if (client) {
    const { error } = await client.storage.from(BUCKET).upload(name, bytes, { contentType, cacheControl: "31536000", upsert: false });
    if (error) throw new UploadError(`Upload failed: ${error.message}`);
    return client.storage.from(BUCKET).getPublicUrl(name).data.publicUrl;
  }

  if (process.env.VERCEL) throw new UploadError("Image storage isn't set up. Add the Supabase keys in Vercel.");
  const dest = path.join(LOCAL_UPLOADS, name);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, bytes);
  return `/uploads/${name}`;
}

const PHOTO_SIZE = 2000;
/** Space around the product, as a share of the square's side, on each edge. */
const PHOTO_MARGIN = 0.06;

/**
 * Makes product photos consistent, whatever they look like when uploaded:
 * trims the empty background around the product (white, grey, or transparent),
 * then centres it on a white 2000 × 2000 square with an even margin.
 * So every photo fills the gallery and the colour thumbnails the same way.
 * If anything goes wrong, the original file is kept as it was.
 */
async function tidyProductPhoto(input: Buffer, type: string, ext: string): Promise<{ bytes: Buffer; contentType: string; ext: string }> {
  try {
    const sharp = (await import("sharp")).default;
    // Respect camera rotation, put transparent areas on white, and cap the working size (enough for a 2000 px result).
    const { data, info } = await sharp(input, { failOn: "none" })
      .rotate()
      .flatten({ background: "#ffffff" })
      .resize(2400, 2400, { fit: "inside", withoutEnlargement: true })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    whitenBackground(data, info.width, info.height);
    // The background is now white: trim it away so only the product (and its shadow) is left.
    const trimmed = await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } })
      .trim({ background: "#ffffff", threshold: 10 })
      .png()
      .toBuffer({ resolveWithObject: true });
    const { width, height } = trimmed.info;
    const inner = Math.round(PHOTO_SIZE * (1 - 2 * PHOTO_MARGIN));
    // Enlarge small products to fill the frame (up to 4×; the gallery shows them at ~500 px, so they stay sharp enough).
    const scale = Math.min(inner / width, inner / height, 4);
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const left = Math.floor((PHOTO_SIZE - w) / 2);
    const top = Math.floor((PHOTO_SIZE - h) / 2);
    const bytes = await sharp(trimmed.data)
      .resize(w, h)
      .extend({ left, right: PHOTO_SIZE - w - left, top, bottom: PHOTO_SIZE - h - top, background: "#ffffff" })
      .webp({ quality: 88 })
      .toBuffer();
    return { bytes, contentType: "image/webp", ext: "webp" };
  } catch (err) {
    console.warn("Product photo kept as uploaded (could not tidy it):", err instanceof Error ? err.message : err);
    return { bytes: input, contentType: type, ext };
  }
}

/**
 * Turns the photo's background white, in place (RGB pixels).
 * Starts from the edges and spreads through pixels close to the background colour, so only
 * background connected to the border changes: a silver or white phone in the middle is left alone,
 * because its outline and shading stop the spread.
 */
function whitenBackground(px: Buffer, width: number, height: number) {
  const at = (x: number, y: number) => (y * width + x) * 3;
  // Background colour: the most common of the four corners (handles a logo or shadow in one corner).
  const corners = [at(0, 0), at(width - 1, 0), at(0, height - 1), at(width - 1, height - 1)].map((i) => [px[i], px[i + 1], px[i + 2]]);
  const dist = (a: number[], i: number) => Math.hypot(a[0] - px[i], a[1] - px[i + 1], a[2] - px[i + 2]);
  const bg = corners.reduce((best, c) => (corners.filter((d) => Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]) < 12).length > corners.filter((d) => Math.hypot(best[0] - d[0], best[1] - d[1], best[2] - d[2]) < 12).length ? c : best));
  const TOLERANCE = 20; // covers soft gradients and JPEG noise in studio backgrounds

  const seen = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;
  const push = (x: number, y: number) => {
    const k = y * width + x;
    if (seen[k]) return;
    seen[k] = 1;
    if (dist(bg, k * 3) <= TOLERANCE) queue[tail++] = k;
  };
  for (let x = 0; x < width; x++) {
    push(x, 0);
    push(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    push(0, y);
    push(width - 1, y);
  }
  while (head < tail) {
    const k = queue[head++];
    px[k * 3] = px[k * 3 + 1] = px[k * 3 + 2] = 255;
    const x = k % width;
    const y = (k - x) / width;
    if (x > 0) push(x - 1, y);
    if (x < width - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < height - 1) push(x, y + 1);
  }
}

/** Uploads every non-empty file in a multi-file input. */
export async function uploadAll(files: FormDataEntryValue[], folder: "products" | "banners" | "brands") {
  const real = files.filter((f): f is File => f instanceof File && f.size > 0);
  return Promise.all(real.map((f) => uploadImage(f, folder)));
}
