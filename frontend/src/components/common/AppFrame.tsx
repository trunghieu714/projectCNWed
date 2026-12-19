"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "../../hooks/useAuth";
import { NotificationProvider } from "../../context/NotificationContext";
import { NetworkBanner } from "./ui";
import { Navbar } from "./Navbar";
import { ChatProvider } from "./ChatDock";

export function AppFrame({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isLoading, user } = useAuth();
  const isAuthPage = pathname === "/login";

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated && !isAuthPage) router.replace("/login");
    if (isAuthenticated && isAuthPage) router.replace("/feed");
  }, [isLoading, isAuthenticated, isAuthPage, pathname, router]);

  if (isAuthPage && !isAuthenticated) {
    return <><NetworkBanner /><main className="flex-1">{children}</main></>;
  }
  if (isLoading || !isAuthenticated || isAuthPage) {
    return <div role="status" className="m-auto text-ui-accent">Đang kiểm tra phiên đăng nhập…</div>;
  }
  return (
    <NotificationProvider key={user?.id}>
      <ChatProvider>
        <NetworkBanner />
        <Navbar />
        <main key={user?.id} className="flex-1">{children}</main>
        {footer}
      </ChatProvider>
    </NotificationProvider>
  );
}
