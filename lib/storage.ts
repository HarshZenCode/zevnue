import { put, del } from "@vercel/blob";
import { writeFile, mkdir, unlink } from "fs/promises";
import { join } from "path";

// Image storage for admin uploads.
//
// Vercel's serverless filesystem is read-only and wiped between invocations, so
// writing to public/uploads there produces URLs that 404 the moment the function
// recycles. When BLOB_READ_WRITE_TOKEN is set we use Vercel Blob (durable CDN);
// otherwise we fall back to local disk so `npm run dev` keeps working unchanged.

const token = process.env.BLOB_READ_WRITE_TOKEN || undefined;

export function usingBlob() {
  return !!token;
}

// Persist bytes and return the URL to store in the database. Blob returns an
// absolute CDN URL; local disk returns a site-relative /uploads path.
export async function saveImage(name: string, bytes: Buffer): Promise<string> {
  if (token) {
    const blob = await put(`uploads/${name}`, bytes, {
      access: "public",
      token,
      addRandomSuffix: false,
    });
    return blob.url;
  }
  const dir = join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, name), bytes);
  return `/uploads/${name}`;
}

// Best-effort cleanup. Blob keys are `uploads/<name>`; the local fallback uses
// the same name under public/uploads. Failures are ignored — a stale image is
// not worth failing a user's save over.
export async function deleteImage(name: string): Promise<void> {
  if (token) {
    await del([`uploads/${name}`], { token }).catch(() => null);
    return;
  }
  await unlink(join(process.cwd(), "public", "uploads", name)).catch(() => null);
}