"use client";

import { useState } from "react";
import { PenLine } from "lucide-react";
import { Avatar, LoadingCard } from "../../components/common/ui";
import { CreatePostModal } from "../../components/feed/CreatePostModal";
import { Feed } from "../../components/feed/Feed";
import { useAuth } from "../../hooks/useAuth";
export default function FeedPage() {
  const { user, tokenData, isAuthenticated, isLoading: isCheckingSession, openAuth } = useAuth();
  const [revision, setRevision] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-6 sm:px-6 sm:py-10">
      <header className="min-w-0">
        <h1 className="text-3xl font-bold tracking-tight text-ui-text sm:text-4xl">Bảng tin</h1>
        <p className="mt-2 text-sm leading-relaxed text-ui-textMuted">
          Chia sẻ buổi tập, hỏi đáp và góp ý về động tác.
        </p>
      </header>

      <section aria-label="Tạo bài viết" className="card flex items-center gap-3 p-3 sm:p-4">
        <Avatar src={user?.avatar_url} name={user?.full_name || tokenData?.username} />
        {isAuthenticated ? (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            disabled={isCheckingSession}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl border border-ui-divider bg-ui-subtle px-3 text-left text-sm font-medium text-ui-text transition hover:border-ui-accentBorder hover:bg-ui-accentSoft disabled:opacity-60"
          >
            <PenLine className="h-4 w-4 shrink-0 text-ui-accent" aria-hidden="true" /> Viết bài mới
          </button>
        ) : isCheckingSession ? (
          <div className="h-11 flex-1 animate-pulse rounded-xl bg-ui-hover" aria-hidden="true" />
        ) : (
          <button type="button" aria-haspopup="dialog" onClick={() => openAuth()} className="flex min-h-11 flex-1 items-center rounded-xl px-3 text-sm font-semibold text-ui-accent hover:bg-ui-hover">
            Đăng nhập để viết bài
          </button>
        )}
      </section>

      <section aria-label="Bài viết trên Bảng tin" className="min-w-0">
        {isCheckingSession ? <LoadingCard /> : (
          <Feed key={`${user?.id ?? "guest"}-${revision}`} cacheHome
            emptyText="Bảng tin chưa có bài viết. Hãy chia sẻ buổi tập đầu tiên của bạn." />
        )}
      </section>

      {isAuthenticated && (
        <CreatePostModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onPostCreated={() => setRevision((value) => value + 1)}
        />
      )}
    </div>
  );
}
