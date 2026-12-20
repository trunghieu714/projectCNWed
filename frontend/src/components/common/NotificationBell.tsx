"use client";

import { useEffect, useId, useRef, useState, type ElementType } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Award, Bell, Check, GraduationCap, Heart, LogIn, Maximize2, MessageCircle, MessageSquare, Minimize2, Upload, X } from "lucide-react";
import { useNotifications } from "../../context/NotificationContext";
import type { NotificationItem } from "../../types/spec";
import { Avatar, ErrorBox, Spinner, timeAgo } from "./ui";
import { useChat } from "./ChatDock";

const icons: Record<string, ElementType> = {
  like: Heart, comment: MessageSquare, message: MessageCircle, new_post: Upload, submission: Upload,
  enrollment_request: GraduationCap, enrollment_result: GraduationCap, score: Award, login_other_device: LogIn,
  submission_private: Upload, score_result: Award,
};

function target(item: NotificationItem) {
  if (item.submission_id) return `/submissions/${item.submission_id}`;
  if (item.type === "submission_private" && item.object_id) return `/submissions/${item.object_id}`;
  if (["like", "comment", "new_post", "submission", "score"].includes(item.type) && item.object_id) return `/posts/${item.object_id}`;
  if (item.type.startsWith("enrollment")) return "/courses";
  if (item.type === "login_other_device") return "/settings";
  return null;
}

export function NotificationList({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter();
  const { openChat } = useChat();
  const { data, error, updating, markRead, refresh } = useNotifications();

  function open(item: NotificationItem) {
    if (!item.read) void markRead(item.id);
    if (item.type === "message" && item.actor?.id) {
      onNavigate?.();
      openChat(item.actor.id, item.actor);
      return;
    }
    const href = target(item);
    if (href) {
      onNavigate?.();
      router.push(href);
    }
  }

  return (
    <div className="p-2">
      <button type="button" onClick={() => void markRead()} disabled={updating || !data?.badge}
        className="mb-1 rounded-lg px-2 py-2 text-sm font-semibold text-ui-accent hover:bg-ui-hover disabled:opacity-50">
        Đánh dấu tất cả đã đọc
      </button>
      {error && <ErrorBox message={error} onRetry={() => void refresh()} />}
      {!data && !error && <div className="p-4" role="status" aria-label="Đang tải thông báo"><Spinner /></div>}
      {data?.notifications.length === 0 && <p className="p-4 text-center text-ui-textSecondary">Chưa có thông báo nào.</p>}
      <ul className="space-y-1">
        {data?.notifications.map((item) => {
          const Icon = icons[item.type] || Bell;
          return (
            <li key={item.id} className={`flex items-center gap-1 rounded-lg pr-2 hover:bg-ui-hover ${item.read ? "" : "bg-ui-accentSoft"}`}>
              <button type="button" onClick={() => open(item)} disabled={!item.read && updating}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 text-left">
                <span className="relative shrink-0">
                  <Avatar src={item.actor?.avatar} name={item.actor?.name || item.title} size={44} />
                  <span className="absolute -bottom-1 -right-1 rounded-full bg-ui-accent p-1 text-white"><Icon className="h-3.5 w-3.5" aria-hidden="true" /></span>
                </span>
                <span className="min-w-0 flex-1 break-words">
                  <span className="block font-semibold">{item.title}</span>
                  <span className="block text-sm">{item.body}</span>
                  <span className={`block text-xs ${item.read ? "text-ui-textSecondary" : "font-semibold text-ui-accent"}`}>{timeAgo(item.created)}</span>
                </span>
              </button>
              {!item.read && (
                <button type="button" onClick={() => void markRead(item.id)} disabled={updating}
                  title="Đánh dấu đã đọc" aria-label={`Đánh dấu đã đọc ${item.title}`}
                  className="rounded-full p-2 text-ui-accent hover:bg-ui-divider disabled:opacity-50">
                  <Check className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const panelId = useId();
  const pathname = usePathname();
  const { data, refresh } = useNotifications();
  const badge = data?.badge ?? 0;

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={root} className="relative ml-auto shrink-0 md:ml-0">
      <button ref={trigger} type="button" aria-label={badge ? `Thông báo, ${badge} chưa đọc` : "Thông báo"}
        title="Thông báo" aria-expanded={open} aria-controls={open ? panelId : undefined}
        onClick={() => { if (!open) void refresh(); setOpen(!open); }}
        className={`relative rounded-lg border p-2 transition ${open ? "border-ui-accentBorder bg-ui-accentSoft text-ui-accent" : "border-transparent text-ui-textMuted hover:bg-ui-hover"}`}>
        <Bell className="h-4 w-4" aria-hidden="true" />
        {badge > 0 && <span className="absolute -right-1.5 -top-1.5 min-w-[18px] rounded-full bg-ui-red px-1 text-center text-[10px] font-bold leading-[18px] text-white">{badge > 99 ? "99+" : badge}</span>}
      </button>
      {open && (
        <section ref={panel} tabIndex={-1} id={panelId} aria-label="Bảng thông báo"
          className={`fixed inset-x-2 top-[4.5rem] z-50 flex min-h-0 flex-col overflow-hidden rounded-2xl border border-ui-divider bg-ui-card shadow-xl outline-none md:left-auto md:right-4 md:transition-[width] ${expanded ? "max-h-[calc(100dvh-5rem)] md:w-[min(34rem,80vw)]" : "max-h-[min(28rem,calc(100dvh-5rem))] md:w-[min(24rem,80vw)]"}`}>
          <header className="flex shrink-0 items-center justify-between gap-2 border-b border-ui-divider px-4 py-3">
            <h2 className="text-lg font-bold">Thông báo</h2>
            <div className="flex items-center gap-1">
              <button type="button" aria-label={expanded ? "Thu nhỏ thông báo" : "Phóng to thông báo"}
                title={expanded ? "Thu nhỏ" : "Phóng to"} onClick={() => setExpanded(!expanded)}
                className="rounded-lg p-2 text-ui-textMuted hover:bg-ui-hover">
                {expanded ? <Minimize2 className="h-4 w-4" aria-hidden="true" /> : <Maximize2 className="h-4 w-4" aria-hidden="true" />}
              </button>
              <button type="button" aria-label="Đóng thông báo" onClick={close} className="rounded-lg p-2 text-ui-textMuted hover:bg-ui-hover">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </header>
          <div className="min-h-0 overflow-y-auto overscroll-contain">
            <NotificationList onNavigate={() => setOpen(false)} />
          </div>
        </section>
      )}
    </div>
  );
}
