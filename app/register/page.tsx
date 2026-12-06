import RegisterForm from "@/components/RegisterForm";

// Server component: reads the Google credentials here, where process.env is
// actually available, and passes a plain boolean down to the client form.
const googleEnabled = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

// Amazon-style flow: /login hands unknown emails off to /register?email=...
export default function RegisterPage({ searchParams }: { searchParams?: { email?: string } }) {
  const initialEmail = typeof searchParams?.email === "string" ? searchParams.email : "";
  return <RegisterForm googleEnabled={googleEnabled} initialEmail={initialEmail} />;
}
