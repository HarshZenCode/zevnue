"use client";
import { ThemeProvider } from "next-themes";
import { SessionProvider } from "next-auth/react";
import { ReactNode } from "react";
import CloudSync from "./CloudSync";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem storageKey="zevnue-theme" disableTransitionOnChange={false}>
        <CloudSync />
        {children}
      </ThemeProvider>
    </SessionProvider>
  );
}
