import { NextResponse } from "next/server";
import { createAndSendLoginCode, RESEND_COOLDOWN_SECONDS } from "@/lib/otp";

// POST { existingEmail: string } → emails a one-time 6-digit login code.
export async function POST(req: Request) {
  let email: string | undefined;
  try {
    const body = await req.json();
    email = typeof body?.email === "string" ? body.email : undefined;
  } catch {
    // fall through to invalid-email handling
  }
  const result = await createAndSendLoginCode(email || "");
  if (!result.ok) {
    switch (result.reason) {
      case "invalid-email":
        return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
      case "cooldown":
        return NextResponse.json(
          { error: "Please wait a minute before requesting another code." },
          { status: 429, headers: { "Retry-After": String(RESEND_COOLDOWN_SECONDS) } }
        );
      case "too-many":
        return NextResponse.json({ error: "Too many pending codes. Try again in a few minutes." }, { status: 429 });
      case "send-failed":
      default:
        return NextResponse.json({ error: "Could not send the code right now. Please try again." }, { status: 502 });
    }
  }
  return NextResponse.json({ sent: true });
}
