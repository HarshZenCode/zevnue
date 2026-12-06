import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import crypto from "crypto";
import { saveImage, deleteImage } from "@/lib/storage";

const ALLOWED = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);
const MAX_BYTES = 4 * 1024 * 1024; // 4MB

// POST multipart {file} -> {url}
//
// Storage is decided by BLOB_READ_WRITE_TOKEN: set, uploads go to Vercel Blob and
// the response is a durable CDN URL. Unset, it falls back to local disk for dev.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if ((session?.user as any)?.role !== "admin") {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }
  try {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "No file received" }, { status: 400 });
    }
    const ext = ALLOWED.get(file.type);
    if (!ext) {
      return NextResponse.json({ error: "Only JPG, PNG or WEBP photos allowed" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Photo must be under 4MB" }, { status: 400 });
    }
    const name =
      form.get("slot") === "logo"
        ? `logo${ext}` // fixed shop-logo slot (overwrites old logo)
        : `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    // Basic magic-byte check (don't trust extension alone)
    const isJpg = bytes[0] === 0xff && bytes[1] === 0xd8;
    const isPng = bytes[0] === 0x89 && bytes[1] === 0x50;
    const isWebp = bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
    if (!(isJpg || isPng || isWebp)) {
      return NextResponse.json({ error: "File is not a real photo" }, { status: 400 });
    }
    if (form.get("slot") === "logo") {
      // remove previous logo in any format
      await Promise.all(
        [".png", ".jpg", ".jpeg", ".webp"].map((e) => deleteImage(`logo${e}`))
      );
    }
    const url = await saveImage(name, bytes);
    return NextResponse.json({ url });
  } catch (e) {
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
