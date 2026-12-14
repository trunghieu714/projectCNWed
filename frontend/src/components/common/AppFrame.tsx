"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "../../hooks/useAuth";
import { AuthDialog } from "../auth/AuthDialog";
import { Navbar } from "./Navbar";

export function AppFrame({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  const isAuthPage = usePathname() === "/login";
  const { authPrompt, closeAuth } = useAuth();

  return (
    <>
      {!isAuthPage && <Navbar />}
      <main className="flex-1">{children}</main>
      {!isAuthPage && footer}
      {!isAuthPage && authPrompt && <AuthDialog message={authPrompt.message} onClose={closeAuth} />}
    </>
  );
}
