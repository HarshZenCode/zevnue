import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import type { NextAuthOptions } from "next-auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { normalizeEmail, verifyLoginCode } from "@/lib/otp";

// Google sign-in is enabled only when both credentials are configured, so the
// build and local dev still work with an empty env.
const googleEnabled = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

/**
 * Resolve a sign-in identity to a DB User row and stamp the JWT with the DB id.
 * Credentials sign-ins already have a row; OAuth profiles do not — without an
 * adapter, user.id is the provider sub and no DB row exists, which broke cart
 * persistence for Google users. Looking up by email (creating a row for
 * first-time OAuth users) also lets the same email share one cart across
 * both login methods.
 */
export async function resolveUserForToken(token: any, user: any) {
  if (!token.email) return token;
  let db = await prisma.user.findUnique({
    where: { email: token.email!.toLowerCase() },
  });
  if (!db) {
    db = await prisma.user.create({
      data: {
        email: token.email!.toLowerCase(),
        name: user.name ?? null,
        image: user.image ?? null,
      },
    });
  }
  (token as any).uid = db.id;
  (token as any).role = db.role ?? "user";
  // Display name for the navbar. The saved signup/DB name wins (so an account
  // registered as "Gaurav" keeps that name even when Google offers its own
  // profile name), then the sign-in identity (Google profile), else null so
  // the UI can show a generic label instead of an email.
  (token as any).name = db.name ?? user?.name ?? (token as any).name ?? null;
  return token;
}

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    ...(googleEnabled
      ? [
          GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            // Force account selection so a visitor is never silently signed
            // into the wrong Google account.
            authorization: { params: { prompt: "select_account" } },
          }),
        ]
      : []),
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(creds) {
        if (!creds?.email || !creds?.password) return null;
        const user = await prisma.user.findUnique({ where: { email: creds.email.toLowerCase() } });
        if (!user?.password) return null;
        const ok = await bcrypt.compare(creds.password, user.password);
        if (!ok) return null;
        return { id: user.id, name: user.name, email: user.email, image: user.image } as any;
      },
    }),
    // "Login with a code sent by email": the 6-digit code is issued by
    // /api/auth/email-code and verified here against the one-time record.
    CredentialsProvider({
      id: "email-code",
      name: "email-code",
      credentials: {
        email: { label: "Email", type: "email" },
        code: { label: "Code", type: "text" },
      },
      async authorize(creds) {
        const email = normalizeEmail(creds?.email);
        if (!email || !creds?.code) return null;
        const valid = await verifyLoginCode(email, creds.code);
        if (!valid) return null;
        let db = await prisma.user.findUnique({ where: { email } });
        if (!db) {
          db = await prisma.user.create({ data: { email } });
        }
        return { id: db.id, name: db.name, email: db.email, image: db.image } as any;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        return resolveUserForToken(token, user);
      }
      // JWTs issued BEFORE name-stamping existed carry no display name —
      // backfill it once from the account row so already-logged-in users get
      // their real name after deploy without re-authenticating. The marker
      // below keeps the DB read from repeating on every session refresh.
      if (token.email && (token as any).nameMarked !== true) {
        const db = await prisma.user.findUnique({
          where: { email: String(token.email).toLowerCase() },
          select: { name: true },
        });
        (token as any).name = db?.name ?? null;
        (token as any).nameMarked = true;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = (token as any).uid;
        (session.user as any).role = (token as any).role ?? "user";
        (session.user as any).name = (token as any).name ?? null;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

export const isGoogleAuthEnabled = googleEnabled;
