"use client";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";

// googleEnabled comes from the SERVER (app/register/page.tsx) for the same
// hydration reason as LoginForm: process.env is stripped from client bundles.
export default function RegisterForm({ googleEnabled, initialEmail = "" }: { googleEnabled: boolean; initialEmail?: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <a href="/" className="font-display text-xl font-black tracking-[0.18em]">ZEVNUE</a>
      <h1 className="font-display text-3xl font-black mt-6">Join ZEVNUE</h1>
      <p className="text-sm opacity-70 mt-1">Get 10% off your first order.</p>
      <div className="card-premium p-6 mt-6 flex flex-col gap-3">
        {err && <div className="text-sm text-red-500 font-semibold">{err}</div>}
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
              Sign up with Google
            </button>
            <div className="flex items-center gap-3 text-xs opacity-60">
              <span className="h-px flex-1 bg-current" />
              or
              <span className="h-px flex-1 bg-current" />
            </div>
          </>
        )}
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="border rounded-xl px-3 py-2.5 text-sm bg-transparent outline-none" />
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" className="border rounded-xl px-3 py-2.5 text-sm bg-transparent outline-none" />
        <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 6)" type="password" className="border rounded-xl px-3 py-2.5 text-sm bg-transparent outline-none" />
        <button
          disabled={loading}
          className="btn-premium w-full disabled:opacity-50"
          onClick={async () => {
            setLoading(true);
            setErr("");
            const r = await fetch("/api/auth/register", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ name, email, password }),
            }).then((x) => x.json());
            if (r.error) {
              setLoading(false);
              return setErr(r.error);
            }
            await signIn("credentials", { email, password, redirect: false });
            setLoading(false);
            router.push("/");
          }}
        >
          {loading ? "Creating..." : "Create account"}
        </button>
        <div className="text-sm text-center">
          Have an account? <Link href="/login" className="font-bold underline">Login</Link>
        </div>
      </div>
    </div>
  );
}
