"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { call, errorMessage } from "../../../services/api";
import { SpecPost } from "../../../types/spec";
import { ErrorBox, LoadingCard } from "../../../components/common/ui";
import { PostCard } from "../../../components/feed/PostCard";
import { useAuth } from "../../../hooks/useAuth";

export default function PostDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { session, isLoading } = useAuth();
  if (isLoading) return <div className="mx-auto max-w-[680px] p-4"><LoadingCard /></div>;
  return <PostDetails key={id + ":" + session?.user_id} id={id} />;
}

function PostDetails({ id }: { id: string }) {
  const [post, setPost] = useState<SpecPost | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPost(null);
    call<SpecPost>("get_post", { id })
      .then(setPost)
      .catch((e) => setError(errorMessage(e)));
  }, [id]);

  useEffect(() => {
    // Bài nộp đang chấm: tải lại để thấy điểm của AI bot
    if (!post?.submission || ["COMPLETED", "FAILED"].includes(post.submission.status)) return;
    const t = setTimeout(() => call<SpecPost>("get_post", { id }).then(setPost).catch(() => {}), 4000);
    return () => clearTimeout(t);
  }, [post, id]);

  return (
    <div className="mx-auto max-w-[680px] px-2 py-4">
      {post?.internal_course_id && <Link className="mb-3 inline-block text-sm font-semibold text-ui-accent"
        href={`/courses/${post.internal_course_id}?tab=feed`}>← Bảng tin lớp</Link>}
      {error ? <ErrorBox message={error} /> : post ? <PostCard key={`${post.id}-${post.submission?.status}`} post={post} /> : <LoadingCard />}
    </div>
  );
}
