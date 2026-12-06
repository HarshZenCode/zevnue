// One-time login codes ("login with a code sent by email").
// Flow: POST /api/auth/email-code creates and emails a 6-digit code;
// the NextAuth "email-code" credentials provider validates it.
// Only bcrypt hashes are stored — the code itself never touches the DB.
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export const CODE_TTL_MINUTES = 10;
export const MAX_ATTEMPTS = 5;
export const RESEND_COOLDOWN_SECONDS = 60;
const MAX_ACTIVE_CODES = 3;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(raw?: string | null): string | null {
  const email = (raw || "").trim().toLowerCase();
  return EMAIL_RE.test(email) ? email : null;
}

export function generateLoginCode(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
}

function hashInput(code: string, email: string): string {
  return `${code}:${email}`;
}

async function sendLoginEmail(email: string, code: string) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return { ok: false as const };
  const from = process.env.BREVO_FROM || "mail@zevnue.com";
  const replyTo = process.env.ZEVNUE_REPLY_TO;
  const html = [
    `<p>Hi,</p>`,
    `<p>Your ZEVNUE login code is:</p>`,
    `<p style="font-size:32px;letter-spacing:6px;font-weight:bold;">${code}</p>`,
    `<p>This code expires in ${CODE_TTL_MINUTES} minutes.</p>`,
    `<p style="color:#888;">If you didn't request this, you can safely ignore this email.</p>`,
  ].join("\n");
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { email: from, name: "ZEVNUE" },
        to: [{ email }],
        ...(replyTo ? { replyTo: { email: replyTo } } : {}),
        subject: "Your ZEVNUE login code",
        htmlContent: html,
        textContent: `Your ZEVNUE login code is ${code}. It expires in ${CODE_TTL_MINUTES} minutes. If you didn't request this, you can safely ignore this email.`,
      }),
    });
    return { ok: res.ok as boolean };
  } catch {
    return { ok: false as const };
  }
}

export async function createAndSendLoginCode(rawEmail: string) {
  const email = normalizeEmail(rawEmail);
  if (!email) return { ok: false as const, reason: "invalid-email" as const };

  const now = Date.now();
  const cooldown = await prisma.loginCode.count({
    where: { email, createdAt: { gte: new Date(now - RESEND_COOLDOWN_SECONDS * 1000) } },
  });
  if (cooldown > 0) return { ok: false as const, reason: "cooldown" as const };

  const active = await prisma.loginCode.count({
    where: { email, consumedAt: null, expiresAt: { gt: new Date(now) } },
  });
  if (active >= MAX_ACTIVE_CODES) return { ok: false as const, reason: "too-many" as const };

  const code = generateLoginCode();
  const codeHash = await bcrypt.hash(hashInput(code, email), 10);
  const created = await prisma.loginCode.create({
    data: { email, codeHash, expiresAt: new Date(now + CODE_TTL_MINUTES * 60_000) },
  });

  // Older unconsumed codes for this email are superseded by this one.
  await prisma.loginCode.deleteMany({
    where: { email, consumedAt: null, id: { not: created.id } },
  });

  const sent = await sendLoginEmail(email, code);
  if (!sent.ok) {
    await prisma.loginCode.delete({ where: { id: created.id } }).catch(() => null);
    return { ok: false as const, reason: "send-failed" as const };
  }
  return { ok: true as const };
}

export async function verifyLoginCode(rawEmail: string, rawCode: string): Promise<boolean> {
  const email = normalizeEmail(rawEmail);
  const code = (rawCode || "").trim();
  if (!email || !/^\d{6}$/.test(code)) return false;

  const record = await prisma.loginCode.findFirst({
    where: { email, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!record) return false;
  if (record.attempts >= MAX_ATTEMPTS) {
    await prisma.loginCode.delete({ where: { id: record.id } }).catch(() => null);
    return false;
  }
  if (record.expiresAt.getTime() < Date.now()) {
    await prisma.loginCode.delete({ where: { id: record.id } }).catch(() => null);
    return false;
  }

  const matches = await bcrypt
    .compare(hashInput(code, email), record.codeHash)
    .catch(() => false);
  if (!matches) {
    await prisma.loginCode.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });
    return false;
  }
  await prisma.loginCode.update({
    where: { id: record.id },
    data: { consumedAt: new Date() },
  });
  return true;
}
