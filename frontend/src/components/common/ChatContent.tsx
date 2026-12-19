"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Send, Trash2 } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { ApiError, call, errorMessage } from "../../services/api";
import { emojify } from "../../lib/emoticons";
import type { ChatMessage, ConversationItem, UserBrief, UserInfo } from "../../types/spec";
import { Avatar, ErrorBox, Spinner, timeAgo } from "../common/ui";

export function ConversationList({ items, onSelect }: {
  items: ConversationItem[];
  onSelect: (id: number, partner: UserBrief) => void;
}) {
  const { session } = useAuth();
  return (
    <ul className="space-y-1 p-2">
      {items.length === 0 && <li className="p-3 text-sm text-ui-textSecondary">Chưa có đoạn chat. Bạn có thể nhắn tin từ trang cá nhân của một thành viên.</li>}
      {items.map((item) => (
        <li key={item.id}>
          <button type="button" onClick={() => item.partner.id && onSelect(item.partner.id, item.partner)}
            className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-ui-hover">
            <Avatar src={item.partner.avatar} name={item.partner.name} size={42} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{item.partner.name}</span>
              <span className={`block truncate text-sm ${item.unread_count ? "font-bold" : "text-ui-textMuted"}`}>
                {item.lastmessage.sender_id === session?.user_id ? "Bạn: " : ""}{emojify(item.lastmessage.message)} · {timeAgo(item.lastmessage.created)}
              </span>
            </span>
            {item.unread_count > 0 && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-ui-accent" aria-label="Chưa đọc" />}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ChatThread({ partnerId, initialPartner, minimized = false, actions, onRead, onChanged, onDeleted }: {
  partnerId: number;
  initialPartner?: UserBrief;
  minimized?: boolean;
  actions?: ReactNode;
  onRead: (partnerId: number) => void;
  onChanged: () => void;
  onDeleted: () => void;
}) {
  const { session } = useAuth();
  const [partner, setPartner] = useState(initialPartner);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [blocked, setBlocked] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);
  const messageVersion = useRef(0);
  const mutating = useRef(false);
  const callbacks = useRef({ onRead, onChanged, onDeleted });
  callbacks.current = { onRead, onChanged, onDeleted };
  const latestId = messages.at(-1)?.id;

  useEffect(() => {
    if (minimized) return;
    let active = true;
    let fetching = false;
    let missingConversation = false;
    async function load() {
      if (mutating.current || fetching || document.visibilityState === "hidden") return;
      fetching = true;
      const version = messageVersion.current;
      try {
        const result = await call<{ partner: UserBrief; is_blocked: boolean; conversation: ChatMessage[] }>(
          "get_conversation", { partner_id: partnerId, index: 0, count: 100 });
        if (!active || version !== messageVersion.current) return;
        missingConversation = false;
        setMessages(result.conversation);
        setPartner(result.partner);
        setBlocked(result.is_blocked);
        setError(null);
        if (result.conversation.some((message) => message.unread && message.sender_id !== session?.user_id)) {
          await call("set_read_message", { partner_id: partnerId });
          if (active) callbacks.current.onRead(partnerId);
        }
      } catch (failure) {
        if (!active || version !== messageVersion.current) return;
        if (failure instanceof ApiError && failure.code === "9994") {
          setMessages([]);
          if (!initialPartner && !missingConversation) {
            const user = await call<UserInfo>("get_user_info", { user_id: partnerId }).catch(() => null);
            if (active && user) {
              setPartner({ id: user.id, username: user.username, name: user.full_name || user.username,
                avatar: user.avatar, role: user.role, role_label: user.role_label });
              setBlocked(user.is_blocked);
            }
          }
          missingConversation = true;
        } else {
          setError(errorMessage(failure));
        }
      } finally {
        fetching = false;
        if (active) setLoading(false);
      }
    }
    void load();
    const timer = window.setInterval(load, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, [initialPartner, minimized, partnerId, session?.user_id]);

  useEffect(() => {
    const list = scroller.current;
    if (list && nearBottom.current) list.scrollTop = list.scrollHeight;
  }, [latestId, minimized]);

  async function change(operation: () => Promise<void>, refreshList = true) {
    if (mutating.current) return;
    mutating.current = true;
    messageVersion.current++;
    setBusy(true);
    setError(null);
    try {
      await operation();
      if (refreshList) callbacks.current.onChanged();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      mutating.current = false;
      setBusy(false);
    }
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = text.trim();
    if (!content || blocked) return;
    void change(async () => {
      const message = await call<ChatMessage>("set_conversation", { partner_id: partnerId, content });
      nearBottom.current = true;
      setMessages((items) => items.some(({ id }) => id === message.id) ? items : [...items, message]);
      setText((value) => value.trim() === content ? "" : value);
    });
  }

  function deleteConversation() {
    if (!window.confirm("Xóa cuộc trò chuyện này ở phía bạn?")) return;
    void change(async () => {
      await call("delete_conversation", { partner_id: partnerId });
      callbacks.current.onDeleted();
    });
  }

  return (
    <>
      <header className="flex shrink-0 items-center gap-2 border-b border-ui-divider px-3 py-2">
        <Avatar src={partner?.avatar} name={partner?.name} href={`/profile/${partnerId}`} size={34} />
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{partner?.name || "Cuộc trò chuyện"}</h2>
        {!minimized && <button type="button" disabled={busy || loading || messages.length === 0}
          aria-label="Xóa cuộc trò chuyện" title="Xóa cuộc trò chuyện" onClick={deleteConversation}
          className="rounded-lg p-2 text-ui-textMuted hover:bg-ui-hover disabled:opacity-40"><Trash2 className="h-4 w-4" /></button>}
        {actions}
      </header>
      {!minimized && (
        <>
          <div ref={scroller} aria-label="Tin nhắn trong cuộc trò chuyện"
            onScroll={(event) => { const list = event.currentTarget; nearBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < 48; }}
            className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-3">
            {loading ? <Spinner /> : messages.length === 0 && <p className="text-center text-sm text-ui-textMuted">Chưa có tin nhắn.</p>}
            {messages.map((message) => {
              const mine = message.sender_id === session?.user_id;
              return (
                <div key={message.id} className={`group flex items-center gap-1 ${mine ? "justify-end" : ""}`}>
                  {mine && <button type="button" disabled={busy} title="Xóa tin nhắn" aria-label="Xóa tin nhắn"
                    className="rounded p-1 text-ui-textMuted hover:bg-ui-hover md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
                    onClick={() => void change(async () => {
                      await call("delete_message", { message_id: message.id });
                      setMessages((items) => items.filter(({ id }) => id !== message.id));
                    })}><Trash2 className="h-3.5 w-3.5" /></button>}
                  <div title={timeAgo(message.created)}
                    className={`max-w-[78%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${mine ? "bg-ui-accent text-white" : "bg-ui-hover text-ui-text"}`}>
                    {emojify(message.message)}
                  </div>
                </div>
              );
            })}
          </div>
          {error && <div className="px-2"><ErrorBox message={error} /></div>}
          {blocked ? <p className="p-3 text-center text-sm text-ui-textMuted">Bạn không thể nhắn tin với người này.</p> : (
            <form onSubmit={send} className="flex shrink-0 items-center gap-2 border-t border-ui-divider p-2.5">
              <input aria-label="Nội dung tin nhắn" value={text} onChange={(event) => setText(event.target.value)}
                placeholder="Nhập tin nhắn…" className="h-10 min-w-0 flex-1 rounded-full bg-ui-hover px-3 text-sm" />
              <button type="submit" disabled={busy || loading || !text.trim()} aria-label="Gửi" className="btn-primary !rounded-full !p-2.5 disabled:opacity-50">
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          )}
        </>
      )}
    </>
  );
}
