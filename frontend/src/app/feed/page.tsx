"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Dumbbell, GraduationCap, PenLine } from "lucide-react";
import { Avatar, LoadingCard } from "../../components/common/ui";
import { CreatePostModal } from "../../components/feed/CreatePostModal";
import { Feed } from "../../components/feed/Feed";
import { useAuth } from "../../hooks/useAuth";
export default function FeedPage() {
  const { user, tokenData, isAuthenticated, isCoach, isLoading: isCheckingSession, openAuth } = useAuth();
  const [revision, setRevision] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-x-8">
      <header className="min-w-0">
        <h1 className="text-3xl font-bold tracking-tight text-ui-text sm:text-4xl">Bảng tin</h1>
        <p className="mt-2 text-sm leading-relaxed text-ui-textMuted">
          Chia sẻ buổi tập, hỏi đáp và góp ý về động tác.
        </p>
      </header>

      <section aria-label="Tạo bài viết" className="card flex items-center gap-3 p-3 sm:p-4 lg:col-start-1 lg:row-start-2">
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

      <aside className="card self-start p-3 sm:p-4 lg:sticky lg:top-20 lg:col-start-2 lg:row-span-3 lg:row-start-1" aria-label="Luyện tập và chấm điểm">
        <h2 className="px-2 pb-3 pt-1 text-sm font-semibold text-ui-text">Luyện tập và chấm điểm</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
          <Link href="/exercises" className="flex min-h-12 items-center gap-2 rounded-xl bg-ui-accentSoft px-2.5 py-2 text-sm font-semibold text-ui-accent transition hover:bg-ui-accent hover:text-white">
            <Dumbbell className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="flex-1">{isCoach ? "Quản lý bài tập và bài nộp" : "Nộp bài để AI chấm điểm"}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
          <Link href="/courses" className="flex min-h-12 items-center gap-3 rounded-xl px-2 py-2 text-sm font-medium text-ui-text transition hover:bg-ui-hover">
            <GraduationCap className="h-5 w-5 shrink-0 text-ui-accent" aria-hidden="true" />
            <span className="flex-1">{isCoach ? "Lớp giảng dạy" : "Khóa học"}</span>
            <ArrowRight className="h-4 w-4 shrink-0 text-ui-textMuted" aria-hidden="true" />
          </Link>
        </div>
      </aside>

      <section aria-label="Bài viết trên Bảng tin" className="min-w-0 lg:col-start-1 lg:row-start-3">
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
