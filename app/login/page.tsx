import LoginForm from "@/components/LoginForm";

// Server component: reads the Google credentials here, where process.env is
// actually available, and passes a plain boolean down to the client form.
const googleEnabled = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export default function LoginPage() {
  return <LoginForm googleEnabled={googleEnabled} />;
}
