"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Dumbbell, GraduationCap, LogIn, LogOut, Menu, Newspaper, Plus, Search, Settings, Shield, X } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { CreateExerciseModal } from "../exercise/CreateExerciseModal";
import { NotificationBell } from "./NotificationBell";
import { ChatBell } from "./ChatDock";
import { Avatar } from "./ui";

export function Navbar() {
  const pathname = usePathname();
  const { user, tokenData, isAuthenticated, isCoach, isAdmin, logout, openAuth } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isExerciseModalOpen, setIsExerciseModalOpen] = useState(false);
  const accountName = user?.full_name || user?.username || tokenData?.username || "";
  const roleLabel = isAdmin ? "Quản trị viên" : isCoach ? "Huấn luyện viên" : "Học viên";
  const profileUrl = `/profile/${user?.id || tokenData?.user_id}`;
  const pages = [
    { href: "/feed", label: "Bảng tin", icon: Newspaper },
    { href: "/courses", label: isCoach ? "Lớp giảng dạy" : "Khóa học", icon: GraduationCap },
    { href: "/exercises", label: isCoach ? "Quản lý bài tập" : "Luyện tập & nộp bài", icon: Dumbbell },
  ];
  const search = { href: "/search", label: "Tìm kiếm", icon: Search };
  const settings = [
    { href: "/settings", label: "Cài đặt", icon: Settings },
    ...(isAdmin ? [{ href: "/admin", label: "Quản trị", icon: Shield }] : []),
  ];

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(href + "/") ||
      (href === "/feed" && pathname.startsWith("/posts/"));
  }

  function showExerciseModal() {
    setMobileMenuOpen(false);
    setIsExerciseModalOpen(true);
  }

  function renderTool({ href, label, icon: Icon }: typeof search) {
    const active = isActive(href);
    return (
      <Link key={href} href={href} title={label} aria-label={label} aria-current={active ? "page" : undefined}
        className={`rounded-lg border p-2 ${active ? "border-ui-accentBorder bg-ui-accentSoft text-ui-accent" : "border-transparent text-ui-textMuted hover:bg-ui-hover hover:text-ui-text"}`}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </Link>
    );
  }

  return (
    <>
      <nav aria-label="Điều hướng chính" className="sticky top-0 z-50 border-b border-ui-divider bg-ui-card/95 text-ui-text backdrop-blur-md">
        <div className="mx-auto max-w-[90rem] px-3 sm:px-6">
          <div className="flex h-16 items-center gap-2 lg:gap-5">
            <Link href="/feed" onClick={() => setMobileMenuOpen(false)} aria-label="MotionAI Coach – Bảng tin"
              className="flex min-w-0 items-center gap-2 font-bold tracking-tight lg:shrink-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ui-accent text-white">
                <Activity className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="truncate">MotionAI Coach</span>
            </Link>

            <div className="hidden min-w-0 flex-1 items-center justify-center gap-1 lg:flex xl:gap-2">
              {pages.map(({ href, label, icon: Icon }) => {
                const active = isActive(href);
                return (
                  <Link key={href} href={href} aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium xl:px-3 ${active ? "bg-ui-accentSoft font-semibold text-ui-accent" : "text-ui-textSecondary hover:bg-ui-hover hover:text-ui-text"}`}>
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />{label}
                  </Link>
                );
              })}
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-0 lg:gap-3">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center gap-0.5 lg:gap-1">
                    <div className="hidden lg:flex">{renderTool(search)}</div>
                    <ChatBell />
                    <NotificationBell />
                    <div className="hidden items-center gap-1 lg:flex">{settings.map(renderTool)}</div>
                  </div>
                  <div className="hidden items-center gap-1 border-l border-ui-divider pl-2 lg:flex">
                    {isCoach && (
                      <button type="button" onClick={showExerciseModal} aria-label="Đăng bài mẫu" title="Đăng bài mẫu"
                        className="flex items-center gap-1.5 rounded-lg bg-ui-accent px-2.5 py-2 text-sm font-semibold text-white hover:bg-ui-accentHover">
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span className="hidden whitespace-nowrap xl:inline">Đăng bài mẫu</span>
                      </button>
                    )}
                    <Link href={profileUrl} aria-label="Trang cá nhân" title={accountName}
                      className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-ui-hover xl:px-2">
                      <Avatar src={user?.avatar_url} name={accountName} size={30} />
                      <span className="hidden max-w-36 min-w-0 leading-tight xl:block">
                        <span className="block truncate text-xs font-semibold">{accountName}</span>
                        <span className="block text-[11px] text-ui-textMuted">{roleLabel}</span>
                      </span>
                    </Link>
                    <button type="button" onClick={logout} aria-label="Đăng xuất" title="Đăng xuất"
                      className="rounded-lg p-2 text-ui-textMuted hover:bg-rose-50 hover:text-ui-red">
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </>
              ) : (
                <button type="button" onClick={() => openAuth()} className="btn-primary">
                  <LogIn className="h-4 w-4" aria-hidden="true" /> Đăng nhập
                </button>
              )}

              <button type="button" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label={mobileMenuOpen ? "Đóng menu" : "Mở menu"} aria-expanded={mobileMenuOpen}
                aria-controls={mobileMenuOpen ? "mobile-navigation" : undefined}
                className="rounded-lg p-2 text-ui-textMuted hover:bg-ui-hover lg:hidden">
                {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <div id="mobile-navigation" className="max-h-[calc(100dvh-4rem)] space-y-2 overflow-y-auto border-t border-ui-divider bg-ui-card px-4 py-3 lg:hidden">
            {isAuthenticated && (
              <Link href={profileUrl} onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-xl bg-ui-hover p-2.5">
                <Avatar src={user?.avatar_url} name={accountName} size={36} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{accountName}</span>
                  <span className="block text-xs text-ui-textMuted">{roleLabel}</span>
                </span>
              </Link>
            )}
            <div className="space-y-1">
              {[...pages, ...(isAuthenticated ? [search, ...settings] : [])].map(({ href, label, icon: Icon }) => {
                const active = isActive(href);
                return (
                  <Link key={href} href={href} onClick={() => setMobileMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${active ? "bg-ui-accentSoft text-ui-accent" : "text-ui-textSecondary hover:bg-ui-hover"}`}>
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />{label}
                  </Link>
                );
              })}
            </div>
            {isAuthenticated && (
              <div className="space-y-1 border-t border-ui-divider pt-2">
                {isCoach && <button type="button" onClick={showExerciseModal}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-ui-accent hover:bg-ui-hover">
                  <Plus className="h-4 w-4" aria-hidden="true" />Đăng bài mẫu
                </button>}
                <button type="button" onClick={() => { setMobileMenuOpen(false); logout(); }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-ui-red hover:bg-ui-hover">
                  <LogOut className="h-4 w-4" aria-hidden="true" />Đăng xuất
                </button>
              </div>
            )}
          </div>
        )}
      </nav>

      {isCoach && (
        <CreateExerciseModal isOpen={isExerciseModalOpen} onClose={() => setIsExerciseModalOpen(false)}
          onSuccess={() => { setIsExerciseModalOpen(false); window.location.reload(); }} />
      )}
    </>
  );
}
