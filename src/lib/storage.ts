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
  const name = `${folder}/${new Date().toISOString().slice(0, 10)}-${randomUUID().slice(0, 8)}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  const client = supabase();
  if (client) {
    const { error } = await client.storage.from(BUCKET).upload(name, bytes, { contentType: file.type, cacheControl: "31536000", upsert: false });
    if (error) throw new UploadError(`Upload failed: ${error.message}`);
    return client.storage.from(BUCKET).getPublicUrl(name).data.publicUrl;
  }

  if (process.env.VERCEL) throw new UploadError("Image storage isn't set up. Add the Supabase keys in Vercel.");
  const dest = path.join(LOCAL_UPLOADS, name);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, bytes);
  return `/uploads/${name}`;
}

/** Uploads every non-empty file in a multi-file input. */
export async function uploadAll(files: FormDataEntryValue[], folder: "products" | "banners" | "brands") {
  const real = files.filter((f): f is File => f instanceof File && f.size > 0);
  return Promise.all(real.map((f) => uploadImage(f, folder)));
}
