import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeEmail } from "@/lib/otp";

// POST { email } → { exists, hasPassword }.
// Powers the Amazon-style login flow: after the customer types their email we
// route them to the password step or straight to email-code sign-in. This
// leaks only what a login attempt would reveal anyway.
export async function POST(req: Request) {
  let email: string | undefined;
  try {
    const body = await req.json();
    email = typeof body?.email === "string" ? body.email : undefined;
  } catch {
    // fall through
  }
  const normalized = normalizeEmail(email);
  if (!normalized) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  const user = await prisma.user.findUnique({
    where: { email: normalized },
    select: { password: true },
  });
  return NextResponse.json({ exists: !!user, hasPassword: !!user?.password });
}
