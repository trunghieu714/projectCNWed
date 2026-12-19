"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChatThread, ConversationList } from "../../components/common/ChatContent";
import { useChat } from "../../components/common/ChatDock";
import { ErrorBox, Spinner } from "../../components/common/ui";

function MessagesInner() {
  const router = useRouter();
  const id = Number(useSearchParams().get("partner"));
  const partnerId = Number.isSafeInteger(id) && id > 0 ? id : null;
  const { inbox, error, refresh, markRead } = useChat();

  return (
    <div className="mx-auto grid h-[calc(100dvh-4rem)] max-w-6xl grid-cols-1 gap-2 p-2 md:grid-cols-[320px_1fr]">
      <aside className={`card overflow-y-auto ${partnerId ? "hidden md:block" : ""}`}>
        <h1 className="border-b border-ui-divider p-3 text-lg font-bold">Đoạn chat</h1>
        {error && <ErrorBox message={error} onRetry={() => void refresh()} />}
        {inbox ? <ConversationList items={inbox.conversations} onSelect={(id) => router.push(`/messages?partner=${id}`)} />
          : !error && <div className="p-4"><Spinner /></div>}
      </aside>
      <section className={`card min-h-0 flex-col ${partnerId ? "flex" : "hidden md:flex"}`}>
        {partnerId ? <ChatThread key={partnerId} partnerId={partnerId} onRead={markRead} onChanged={refresh}
          onDeleted={() => router.push("/messages")}
          actions={<button type="button" className="btn-ghost md:hidden" onClick={() => router.push("/messages")}>Quay lại</button>} />
          : <p className="m-auto text-ui-textMuted">Chọn một cuộc trò chuyện</p>}
      </section>
    </div>
  );
}

export default function MessagesPage() {
  return <Suspense fallback={null}><MessagesInner /></Suspense>;
}
