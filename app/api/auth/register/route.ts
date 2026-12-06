import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  try {
    const { name, email, password } = await req.json();
    if (typeof name !== 'string' && name !== undefined) return NextResponse.json({ error: 'Invalid name' }, { status: 400 });
    if (typeof email === 'string' && email.length > 120) return NextResponse.json({ error: 'Email too long' }, { status: 400 });
    if (typeof password === 'string' && password.length > 72) return NextResponse.json({ error: 'Password max 72 chars' }, { status: 400 });
    if (typeof email !== "string" || !/^[^@]+@[^@]+[.][^@]+$/ .test(email) || typeof password !== "string") return NextResponse.json({ error: "Valid email + password required" }, { status: 400 });
    if (password.length < 6) return NextResponse.json({ error: "Password min 6 chars" }, { status: 400 });
    const exists = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (exists) return NextResponse.json({ error: "Email already registered. Please login." }, { status: 400 });
    const hash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name: name || email.split("@")[0], email: email.toLowerCase(), password: hash },
    });
    return NextResponse.json({ id: user.id, email: user.email });
  } catch (e: any) {
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
