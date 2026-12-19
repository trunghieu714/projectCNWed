"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Maximize2, MessageCircle, Minus, X } from "lucide-react";
import { call, errorMessage } from "../../services/api";
import type { ConversationItem, UserBrief } from "../../types/spec";
import { ChatThread, ConversationList } from "./ChatContent";
import { ErrorBox, Spinner } from "./ui";

type ChatInbox = { conversations: ConversationItem[]; numNewMessage: number };
type ChatState = {
  inbox: ChatInbox | null;
  error: string | null;
  refresh: () => Promise<void>;
  openChat: (id: number, partner?: UserBrief) => void;
  markRead: (id: number) => void;
};
const ChatContext = createContext<ChatState | null>(null);

export function useChat() {
  const chat = useContext(ChatContext);
  if (!chat) throw new Error("ChatProvider is required");
  return chat;
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const [inbox, setInbox] = useState<ChatInbox | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [thread, setThread] = useState<{ id: number; partner?: UserBrief }>();
  const [minimized, setMinimized] = useState(false);
  const version = useRef(0);
  const dock = useRef<HTMLElement>(null);
  const activePartner = thread?.id;

  useEffect(() => {
    if (activePartner && !minimized) dock.current?.focus({ preventScroll: true });
  }, [activePartner, minimized]);

  const refresh = useCallback(async () => {
    const request = ++version.current;
    try {
      const next = await call<ChatInbox>("get_list_conversation", { index: 0, count: 50 });
      if (request === version.current) {
        setInbox(next);
        setError(null);
      }
    } catch (failure) {
      if (request === version.current) setError(errorMessage(failure));
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 10000);
    window.addEventListener("focus", refresh);
    return () => {
      version.current++;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh]);

  function openChat(id: number, partner?: UserBrief) {
    if (!Number.isSafeInteger(id) || id < 1) return;
    setThread({ id, partner });
    setMinimized(false);
  }

  function markRead(id: number) {
    setInbox((current) => {
      if (!current?.conversations.some((item) => item.partner.id === id && item.unread_count)) return current;
      return {
        numNewMessage: Math.max(0, current.numNewMessage - 1),
        conversations: current.conversations.map((item) =>
          item.partner.id === id ? { ...item, unread_count: 0 } : item),
      };
    });
    void refresh();
  }

  return (
    <ChatContext.Provider value={{ inbox, error, refresh, openChat, markRead }}>
      {children}
      {thread && (
        <section ref={dock} tabIndex={-1} aria-label="Cửa sổ chat"
          onKeyDown={(event) => { if (event.key === "Escape") setMinimized(true); }}
          className={`fixed bottom-2 right-2 z-[60] flex w-[min(23rem,calc(100vw-1rem))] flex-col overflow-hidden rounded-2xl border border-ui-divider bg-ui-card shadow-xl outline-none sm:bottom-4 sm:right-4 ${minimized ? "" : "h-[min(32rem,calc(100dvh-5.5rem))]"}`}>
          <ChatThread key={thread.id} partnerId={thread.id} initialPartner={thread.partner} minimized={minimized}
            onRead={markRead} onChanged={refresh} onDeleted={() => setThread(undefined)}
            actions={
              <>
                <button type="button" aria-label={minimized ? "Mở lại chat" : "Thu nhỏ chat"}
                  onClick={() => setMinimized(!minimized)} className="rounded-lg p-2 text-ui-textMuted hover:bg-ui-hover">
                  {minimized ? <Maximize2 className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
                </button>
                <button type="button" aria-label="Đóng chat" onClick={() => setThread(undefined)}
                  className="rounded-lg p-2 text-ui-textMuted hover:bg-ui-hover"><X className="h-4 w-4" /></button>
              </>
            } />
        </section>
      )}
    </ChatContext.Provider>
  );
}

export function ChatBell() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const id = useId();
  const { inbox, error, refresh, openChat } = useChat();
  const unread = inbox?.numNewMessage ?? 0;

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={root} className="shrink-0">
      <button ref={trigger} type="button" title="Tin nhắn"
        aria-label={unread ? `Tin nhắn, ${unread} đoạn chat chưa đọc` : "Tin nhắn"}
        aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => { if (!open) void refresh(); setOpen(!open); }}
        className={`relative rounded-lg border p-2 transition ${open ? "border-ui-accentBorder bg-ui-accentSoft text-ui-accent" : "border-transparent text-ui-textMuted hover:bg-ui-hover"}`}>
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        {unread > 0 && <span className="absolute -right-1.5 -top-1.5 min-w-[18px] rounded-full bg-ui-red px-1 text-center text-[10px] font-bold leading-[18px] text-white">{unread > 99 ? "99+" : unread}</span>}
      </button>
      {open && (
        <section ref={panel} id={id} tabIndex={-1} aria-label="Danh sách tin nhắn"
          className="fixed inset-x-2 top-[4.5rem] z-50 flex max-h-[min(28rem,calc(100dvh-5rem))] flex-col overflow-hidden rounded-2xl border border-ui-divider bg-ui-card shadow-xl outline-none md:left-auto md:right-4 md:w-[min(24rem,80vw)]">
          <header className="flex shrink-0 items-center justify-between border-b border-ui-divider px-4 py-3">
            <h2 className="text-lg font-bold">Tin nhắn</h2>
            <button type="button" aria-label="Đóng danh sách tin nhắn"
              onClick={() => { setOpen(false); trigger.current?.focus(); }}
              className="rounded-lg p-2 text-ui-textMuted hover:bg-ui-hover"><X className="h-4 w-4" /></button>
          </header>
          <div className="min-h-0 overflow-y-auto overscroll-contain">
            {error && <div className="p-2"><ErrorBox message={error} onRetry={() => void refresh()} /></div>}
            {inbox ? <ConversationList items={inbox.conversations} onSelect={(partnerId, partner) => {
              openChat(partnerId, partner);
              setOpen(false);
            }} /> : !error && <div className="p-4" role="status" aria-label="Đang tải tin nhắn"><Spinner /></div>}
          </div>
        </section>
      )}
    </div>
  );
}
