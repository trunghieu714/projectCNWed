"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Dumbbell, Newspaper, LogIn, LogOut, Menu, X, GraduationCap, Plus, Bell, MessageCircle, Search, Settings, Shield } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { call } from "../../services/api";
import { CreateExerciseModal } from "../exercise/CreateExerciseModal";

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const { user, tokenData, isAuthenticated, isCoach, isAdmin, logout, openAuth } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isExerciseModalOpen, setIsExerciseModalOpen] = useState(false);
  const [badge, setBadge] = useState(0);
  const [unreadChats, setUnreadChats] = useState(0);

  // Số thông báo / tin nhắn chưa đọc, cập nhật định kỳ
  useEffect(() => {
    if (!isAuthenticated) return;
    const poll = () => {
      call<any>("get_notification", { index: 0, count: 1 }).then((n) => setBadge(n.badge)).catch(() => {});
      call<any>("get_list_conversation", { index: 0, count: 1 }).then((c) => setUnreadChats(c.numNewMessage)).catch(() => {});
    };
    poll();
    const t = setInterval(poll, 20000);
    return () => clearInterval(t);
  }, [isAuthenticated]);

  const iconLinks = [
    { href: "/search", label: "Tìm kiếm", icon: Search, count: 0 },
    { href: "/messages", label: "Tin nhắn", icon: MessageCircle, count: unreadChats },
    { href: "/notifications", label: "Thông báo", icon: Bell, count: badge },
    { href: "/settings", label: "Cài đặt", icon: Settings, count: 0 },
    ...(isAdmin ? [{ href: "/admin", label: "Quản trị", icon: Shield, count: 0 }] : []),
  ];

  // Dynamic Navigation Links theo vai trò
  const navLinks = [
    { href: "/feed", label: "Bảng tin", icon: Newspaper },
    {
      href: "/courses",
      label: isCoach ? "Lớp Giảng Dạy" : "Khóa Học",
      icon: GraduationCap,
    },
    {
      href: "/exercises",
      label: isCoach ? "Quản Lý Bài Tập" : "Luyện Tập & Nộp Bài",
      icon: Dumbbell,
    },
  ];

  const isNavActive = (href: string) => pathname === href || pathname?.startsWith(`${href}/`) ||
    (href === "/feed" && pathname?.startsWith("/posts/"));

  return (
    <>
      <nav className="sticky top-0 z-50 border-b border-ui-divider bg-ui-card/95 text-ui-text backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-2">
            {/* Logo Brand */}
            <Link href="/feed" aria-label="MotionAI Coach – Bảng tin" className="flex items-center gap-2.5 font-bold text-lg tracking-tight">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ui-accent">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <span className="whitespace-nowrap text-base md:hidden xl:inline">
                MotionAI Coach
              </span>
            </Link>

            {/* Desktop Nav Items */}
            <div className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = isNavActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    title={link.label}
                    aria-label={link.label}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                      isActive
                        ? "bg-ui-accentSoft font-semibold text-ui-accent"
                        : "text-ui-textSecondary hover:text-ui-text hover:bg-ui-hover"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className={link.href === "/feed" ? "whitespace-nowrap" : "hidden whitespace-nowrap xl:inline"}>{link.label}</span>
                  </Link>
                );
              })}
            </div>

            {/* User Auth Section */}
            <div className="hidden md:flex items-center gap-3">
              {isAuthenticated && (user || tokenData) ? (
                <div className="flex items-center gap-3">
                  {/* Tìm kiếm, tin nhắn, thông báo, cài đặt, quản trị */}
                  <div className="flex items-center gap-1">
                    {iconLinks.map(({ href, label, icon: Icon, count }) => (
                      <Link
                        key={href}
                        href={href}
                        title={label}
                        aria-label={label}
                        className={`relative p-2 rounded-lg transition border ${
                          pathname?.startsWith(href)
                            ? "bg-ui-accentSoft text-ui-accent border-ui-accentBorder"
                            : "border-transparent text-ui-textMuted hover:bg-ui-hover hover:text-ui-text"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        {count > 0 && (
                          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] rounded-full bg-ui-red px-1 text-center text-[10px] font-bold leading-[18px] text-white">
                            {count > 99 ? "99+" : count}
                          </span>
                        )}
                      </Link>
                    ))}
                  </div>

                  {/* Nút đăng bài mẫu nhanh dành riêng cho Huấn Luyện Viên */}
                  {isCoach && (
                    <button
                      onClick={() => setIsExerciseModalOpen(true)}
                      className="btn-primary whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Đăng bài mẫu
                    </button>
                  )}

                  {/* Huy hiệu vai trò nổi bật (bấm để vào trang cá nhân) */}
                  <Link
                    href={`/profile/${user?.id || tokenData?.user_id}`}
                    title="Trang cá nhân"
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                      isCoach
                        ? "bg-amber-50 border-amber-200 text-ui-orange shadow-sm shadow-amber-500/10"
                        : "bg-emerald-50 border-emerald-200 text-ui-green shadow-sm shadow-emerald-500/10"
                    }`}
                  >
                    <span className="text-sm">{isCoach ? "🎖️" : "🎓"}</span>
                    <span className="hidden max-w-32 truncate font-semibold text-ui-text 2xl:inline">
                      {user?.full_name || user?.username || tokenData?.username}
                    </span>
                    <span
                      className={`whitespace-nowrap px-1.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                        isCoach ? "bg-amber-50 text-ui-orange" : "bg-emerald-50 text-ui-green"
                      }`}
                    >
                      {isAdmin ? "Quản Trị" : isCoach ? "Huấn Luyện Viên" : "Học Viên"}
                    </span>
                  </Link>

                  <button
                    onClick={logout}
                    className="rounded-lg p-2 text-ui-textMuted transition hover:bg-rose-50 hover:text-ui-red"
                    title="Đăng xuất"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => openAuth()}
                  className="btn-primary"
                >
                  <LogIn className="w-4 h-4" />
                  Đăng nhập
                </button>
              )}
            </div>

            {/* Mobile Menu Button */}
            <div className="flex md:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label={mobileMenuOpen ? "Đóng menu" : "Mở menu"}
                aria-expanded={mobileMenuOpen}
                className="p-2 rounded-lg bg-ui-hover text-ui-textMuted hover:text-ui-text"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-ui-divider bg-ui-card px-4 pt-2 pb-4 space-y-2">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                aria-current={isNavActive(link.href) ? "page" : undefined}
                className={`block px-3 py-2 rounded-md text-base font-medium ${isNavActive(link.href) ? "bg-ui-accentSoft text-ui-accent" : "text-ui-textSecondary hover:text-ui-text hover:bg-ui-hover"}`}
              >
                {link.label}
              </Link>
            ))}
            {isAuthenticated &&
              [{ href: `/profile/${user?.id || tokenData?.user_id}`, label: "Trang cá nhân", count: 0 }, ...iconLinks].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2 rounded-md text-base font-medium text-ui-textSecondary hover:text-ui-text hover:bg-ui-hover"
                >
                  {link.label}
                  {link.count > 0 && <span className="rounded-full bg-ui-red px-2 text-xs font-bold text-white">{link.count}</span>}
                </Link>
              ))}
            {isCoach && (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsExerciseModalOpen(true);
                }}
                className="w-full text-left px-3 py-2 rounded-md text-base font-bold text-ui-orange hover:bg-ui-hover"
              >
                + Đăng Bài Mẫu Mới (HLV)
              </button>
            )}
            {isAuthenticated ? (
              <button
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-md text-base font-medium text-ui-red hover:bg-ui-hover"
              >
                Đăng xuất ({user?.username} - {isCoach ? "HLV" : "Học Viên"})
              </button>
            ) : (
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAuth();
                }}
                className="block w-full rounded-md px-3 py-2 text-left text-base font-medium text-ui-accent hover:bg-ui-hover"
              >
                Đăng nhập / Đăng ký
              </button>
            )}
          </div>
        )}
      </nav>

      {/* Modal đăng bài tập mẫu dành cho HLV */}
      {isCoach && (
        <CreateExerciseModal
          isOpen={isExerciseModalOpen}
          onClose={() => setIsExerciseModalOpen(false)}
          onSuccess={() => {
            setIsExerciseModalOpen(false);
            window.location.reload();
          }}
        />
      )}
    </>
  );
};
