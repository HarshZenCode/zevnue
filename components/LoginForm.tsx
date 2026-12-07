"use client";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

// Amazon-style login wizard:
//   1. email step  → Continue
//   2a. account with password  → password step ("Enter your password")
//   2b. account without password → straight to the code step
//   2c. unknown email → "new to ZEVNUE" step (create account or code login)
// Every step keeps an escape hatch back (Change / another way), like Amazon.
//
// googleEnabled is passed in from the SERVER (app/login/page.tsx). It must
// never be read from process.env in here: non-NEXT_PUBLIC_ vars are stripped
// from client bundles, so the flag would evaluate false on hydration and React
// would delete the button immediately after it appeared.
type Step = "email" | "password" | "new" | "code";

function maskEmail(e: string) {
  const at = e.indexOf("@");
  if (at <= 0) return e;
  const local = e.slice(0, at);
  const domain = e.slice(at);
  if (local.length <= 2) return `${local[0]}•••${domain}`;
  return `${local[0]}${"•".repeat(Math.max(4, local.length - 2))}${local[local.length - 1]}${domain}`;
}

export default function LoginForm({ googleEnabled }: { googleEnabled: boolean }) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setInterval(() => setResendIn((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [resendIn]);

  function goEmail() {
    setStep("email");
    setErr("");
    setMsg("");
    setPassword("");
    setCode("");
  }

  async function sendCode(target = email) {
    setErr("");
    setMsg("");
    setLoading(true);
    const r = await fetch("/api/auth/email-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: target }),
    });
    const data = await r.json().catch(() => ({}));
    setLoading(false);
    if (!r.ok) {
      setErr(data?.error || "Could not send the code.");
      return;
    }
    setEmail(target);
    setStep("code");
    setResendIn(60);
    setMsg("Code sent! Check your email (and spam folder).");
    setTimeout(() => codeRef.current?.focus(), 50);
  }

  async function continueWithEmail() {
    setErr("");
    setMsg("");
    setLoading(true);
    const r = await fetch("/api/auth/account-lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await r.json().catch(() => ({}));
    setLoading(false);
    if (!r.ok) {
      setErr(data?.error || "Something went wrong. Try again.");
      return;
    }
    if (!data.exists) {
      setStep("new");
      return;
    }
    if (data.hasPassword) {
      setStep("password");
      return;
    }
    // Existing account with no password (Google / code login only) → code step.
    await sendCode();
  }

  async function submitPassword() {
    setLoading(true);
    setErr("");
    const r = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (r?.error) return setErr("Invalid email or password");
    router.push("/");
  }

  async function submitCode() {
    setLoading(true);
    setErr("");
    const r = await signIn("email-code", { email, code, redirect: false });
    setLoading(false);
    if (r?.error) {
      setErr("Wrong or expired code. Request a new one.");
      return;
    }
    router.push("/");
  }

  const masked = maskEmail(email.trim().toLowerCase());

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <a href="/" className="font-display text-xl font-black tracking-[0.18em]">ZEVNUE</a>
      <h1 className="font-display text-3xl font-black mt-6">Welcome back</h1>
      <p className="text-sm opacity-70 mt-1">Login to track orders & checkout faster.</p>
      <div className="card-premium p-6 mt-6 flex flex-col gap-3">
        {err && <div className="text-sm text-red-500 font-semibold">{err}</div>}

        {/* Step 1 — email */}
        {step === "email" && (
          <>
            {googleEnabled && (
              <>
                <button
                  type="button"
                  onClick={() => signIn("google", { callbackUrl: "/" })}
                  className="w-full flex items-center justify-center gap-2.5 border rounded-xl px-3 py-2.5 text-sm font-semibold hover:opacity-90 transition-opacity"
                >
                  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59A14.41 14.41 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.94 23.94 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                  Continue with Google
                </button>
                <div className="flex items-center gap-3 text-xs opacity-60">
                  <span className="h-px flex-1 bg-current" />
                  or
                  <span className="h-px flex-1 bg-current" />
                </div>
              </>
            )}
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && email.includes("@")) continueWithEmail(); }}
              placeholder="Email"
              type="email"
              autoComplete="email"
              className="border rounded-xl px-3 py-2.5 text-sm bg-transparent outline-none"
            />
            <button disabled={loading || !email.includes("@")} className="btn-premium w-full disabled:opacity-50" onClick={continueWithEmail}>
              {loading ? "Checking..." : "Continue"}
            </button>
            <div className="text-sm text-center">
              New here? <Link href="/register" className="font-bold underline">Create account</Link>
            </div>
          </>
        )}

        {/* Step 2a — password (account exists with a password) */}
        {step === "password" && (
          <>
            <h2 className="font-display text-2xl font-black">Enter your password</h2>
            <div className="text-sm">
              <span className="font-semibold">{masked}</span>{" "}
              <button type="button" className="text-blue-600 hover:underline" onClick={goEmail}>Change</button>
            </div>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && password) submitPassword(); }}
              placeholder="Password"
              type="password"
              autoComplete="current-password"
              className="border rounded-xl px-3 py-2.5 text-sm bg-transparent outline-none"
            />
            <button type="button" className="text-xs text-left underline opacity-70 hover:opacity-100">
              Forgot password?
            </button>
            <button disabled={loading || !password} className="btn-premium w-full disabled:opacity-50" onClick={submitPassword}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
            <div className="flex items-center gap-3 text-xs opacity-60">
              <span className="h-px flex-1 bg-current" />
              or
              <span className="h-px flex-1 bg-current" />
            </div>
            <button type="button" disabled={loading} className="w-full border rounded-xl px-3 py-2.5 text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50" onClick={() => sendCode()}>
              Email code to {masked}
            </button>
            <button type="button" className="text-xs text-center underline opacity-70 hover:opacity-100" onClick={goEmail}>
              Sign in another way
            </button>
          </>
        )}

        {/* Step 2b — unknown email (Amazon's "new to us" screen) */}
        {step === "new" && (
          <>
            <h2 className="font-display text-2xl font-black">It looks like you are new to ZEVNUE</h2>
            <div className="text-sm">
              <span className="font-semibold">{masked}</span>{" "}
              <button type="button" className="text-blue-600 hover:underline" onClick={goEmail}>Change</button>
            </div>
            <Link href={`/register?email=${encodeURIComponent(email.trim().toLowerCase())}`} className="btn-premium w-full text-center">
              Proceed to create account
            </Link>
            <div className="flex items-center gap-3 text-xs opacity-60">
              <span className="h-px flex-1 bg-current" />
              or
              <span className="h-px flex-1 bg-current" />
            </div>
            <button type="button" disabled={loading} className="w-full border rounded-xl px-3 py-2.5 text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50" onClick={() => sendCode()}>
              Get a login code by email
            </button>
            <button type="button" className="text-xs text-center underline opacity-70 hover:opacity-100" onClick={goEmail}>
              Try another email
            </button>
          </>
        )}

        {/* Step 2c — email code entry */}
        {step === "code" && (
          <>
            <h2 className="font-display text-2xl font-black">Enter the 6-digit code</h2>
            <div className="text-sm">
              We sent a code to <span className="font-semibold">{masked}</span>{" "}
              <button type="button" className="text-blue-600 hover:underline" onClick={goEmail}>Change</button>
            </div>
            <input
              ref={codeRef}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              onKeyDown={(e) => { if (e.key === "Enter" && code.length === 6) submitCode(); }}
              placeholder="6-digit code"
              inputMode="numeric"
              autoComplete="one-time-code"
              className="border rounded-xl px-3 py-2.5 text-sm text-center text-xl tracking-[0.5em] bg-transparent outline-none"
            />
            <button disabled={loading || code.length !== 6} className="btn-premium w-full disabled:opacity-50" onClick={submitCode}>
              {loading ? "Verifying..." : "Verify & Continue"}
            </button>
            <button type="button" disabled={loading || resendIn > 0} className="text-xs text-center underline opacity-70 hover:opacity-100 disabled:opacity-40" onClick={() => sendCode()}>
              {resendIn > 0 ? `Resend code in ${resendIn}s` : "Resend code"}
            </button>
            <button type="button" className="text-xs text-center underline opacity-70 hover:opacity-100" onClick={goEmail}>
              Try another way
            </button>
          </>
        )}

        {msg && <div className="text-xs text-center font-semibold">{msg}</div>}
        <div className="text-xs text-center opacity-70">
          Having trouble? Contact support for help.
        </div>
      </div>
    </div>
  );
}
