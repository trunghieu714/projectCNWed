"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, MessageSquare, Award, Play, User as UserIcon, Share2, Bot, Send, Video, MoreHorizontal, Pencil, Trash2, Flag, Ban, UploadCloud, FileText, Download, Axis3d } from "lucide-react";
import { Post, CommentItem } from "../../types/post";
import { postService } from "../../services/apiClient";
import { call, errorMessage, mediaUrl } from "../../services/api";
import { emojify } from "../../lib/emoticons";
import { useAuth } from "../../hooks/useAuth";
import { Modal, ReportFrame } from "../common/ui";
import { Skeleton3DViewer } from "../player/Skeleton3DViewer";
import { VideoPostModal } from "./VideoPostModal";

interface PostCardProps {
  post: Post;
  /** Gọi khi bài bị xóa hoặc tác giả bị chặn (để danh sách bỏ bài này đi) */
  onRemoved?: (postId: number) => void;
}

const PREVIEW_CHARS = 280;
const REPORT_SUBJECTS = ["Nội dung không phù hợp", "Spam", "Bạo lực", "Thông tin sai sự thật", "Khác"];

function PostVideo({ url, label, poster }: { url: string; label: string; poster?: string | null }) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[min(28rem,65svh)] overflow-hidden rounded-lg bg-black">
      <video src={mediaUrl(url)} poster={poster ? mediaUrl(poster) : undefined}
        aria-label={label} controls playsInline preload="metadata"
        className="absolute inset-0 h-full w-full object-contain" />
    </div>
  );
}

export const PostCard: React.FC<PostCardProps> = ({ post: initialPost, onRemoved }) => {
  const router = useRouter();
  const { isAuthenticated, tokenData, openAuth } = useAuth();
  const [post, setPost] = useState<Post>(initialPost);
  const [likesCount, setLikesCount] = useState<number>(initialPost.likes_count);
  const [isLiked, setIsLiked] = useState<boolean>(!!initialPost.is_liked);
  const [showComments, setShowComments] = useState<boolean>(true);
  const [comments, setComments] = useState<CommentItem[]>(initialPost.comments || []);
  const [newComment, setNewComment] = useState<string>("");
  const [isSendingComment, setIsSendingComment] = useState<boolean>(false);
  const [expanded, setExpanded] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [modal, setModal] = useState<"submit" | "edit" | "report" | null>(null);
  const [reportSubject, setReportSubject] = useState<string>(REPORT_SUBJECTS[0]);
  const [reportDetails, setReportDetails] = useState<string>("");
  const [detailHtml, setDetailHtml] = useState<string | null>(null);
  const [skeletonUrl, setSkeletonUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPost(initialPost);
    setLikesCount(initialPost.likes_count);
    setIsLiked(!!initialPost.is_liked);
    if (initialPost.comments) setComments(initialPost.comments);
  }, [initialPost]);

  // Bài lấy từ API theo đặc tả không kèm bình luận -> tải riêng
  useEffect(() => {
    if (initialPost.comments) return;
    call<any[]>("get_comment", { id: initialPost.id, index: 0, count: 100 })
      .then((list) => setComments(list.map((c) => ({ ...c, content: c.comment ?? c.content, created_at: c.created ?? c.created_at }))))
      .catch(() => {});
  }, [initialPost.id, initialPost.comments]);

  const requireLogin = () => {
    if (!isAuthenticated) openAuth();
    return isAuthenticated;
  };

  const handleLike = async () => {
    if (!requireLogin()) return;
    try {
      const res = await postService.likePost(post.id);
      setLikesCount(res.likes_count);
      setIsLiked((res as any).is_liked ?? !isLiked);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || isSendingComment) return;
    if (newComment.trim().split(/\s+/).length > 500) {
      setError("Bình luận vượt quá 500 từ.");
      return;
    }

    setIsSendingComment(true);
    try {
      const cmt = await postService.addComment(post.id, newComment.trim());
      setComments((prev) => [...prev, cmt]);
      setNewComment("");
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.response?.data?.detail?.message || "Gửi bình luận thất bại.");
    } finally {
      setIsSendingComment(false);
    }
  };

  const reload = async () => {
    try {
      setPost(await call<Post>("get_post", { id: post.id }));
    } catch {}
  };

  // Slide 8: tải result.zip (report.html + result.json + video ghép) của bài nộp
  const downloadResultZip = async () => {
    const tab = window.open("", "_blank");   // mở tab ngay trong lúc click để không bị chặn popup
    try {
      const res = await call<{ url: string }>("get_grading_result", { id: post.id });
      if (tab) tab.location.href = mediaUrl(res.url);
      else window.open(mediaUrl(res.url), "_blank");
    } catch (err) {
      tab?.close();
      setError(errorMessage(err));
    }
  };

  // Khung xương 3D HLV - HV hiện ngay dưới bình luận điểm (bấm lần nữa để ẩn)
  const toggleSkeleton3D = async () => {
    if (skeletonUrl) {
      setSkeletonUrl(null);
      return;
    }
    try {
      const res = await call<{ skeleton_url?: string | null }>("get_grading_result", { id: post.id });
      if (!res.skeleton_url) throw new Error("no-skeleton");
      setSkeletonUrl(res.skeleton_url);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const handleDelete = async () => {
    setMenuOpen(false);
    if (!confirm("Xóa bài viết này? Thao tác không thể hoàn tác.")) return;
    try {
      await call("delete_post", { id: post.id });
      onRemoved?.(post.id);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const handleBlock = async () => {
    setMenuOpen(false);
    if (!confirm(`Chặn ${post.author?.username}? Hai người sẽ không xem được trang và không nhắn tin được với nhau.`)) return;
    try {
      await call("set_block", { user_id: post.user_id, type: 0 });
      onRemoved?.(post.id);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const handleReport = async () => {
    try {
      await call("report_post", { id: post.id, subject: reportSubject, details: reportDetails });
      setModal(null);
      setReportDetails("");
      alert("Đã gửi báo cáo. Cảm ơn bạn!");
    } catch (err) {
      setModal(null);
      setError(errorMessage(err));
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  const isOwner = tokenData?.user_id === post.user_id;
  const content = emojify(post.content || "");
  const isLong = content.length > PREVIEW_CHARS;

  return (
    <div className="card p-4 sm:p-5">
      {/* Header bài đăng */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <Link href={`/profile/${post.user_id}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ui-accentSoft text-sm font-bold text-ui-accent">
            {post.author?.username?.[0]?.toUpperCase() || <UserIcon className="w-5 h-5" />}
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/profile/${post.user_id}`} className="font-semibold text-sm hover:underline">{post.author?.username || `User #${post.user_id}`}</Link>
              <span className="text-[10px] bg-ui-hover text-ui-textMuted px-2 py-0.5 rounded-full border border-ui-border uppercase font-semibold">
                {post.author?.role || "student"}
              </span>
              {post.is_exercise && (
                <span className="text-[10px] bg-amber-50 text-ui-orange px-2 py-0.5 rounded-full border border-amber-200 font-semibold">
                  Bài tập · {post.submissions_count ?? 0} bài nộp
                </span>
              )}
              {post.lecturer && (
                <span className="text-[11px] text-ui-textMuted">nộp bài của <span className="font-semibold text-ui-textSecondary">{post.lecturer.username}</span></span>
              )}
            </div>
            <p className="text-[11px] text-ui-textMuted">
              <Link href={`/posts/${post.id}`} className="hover:underline">{formatDate(post.created_at)}</Link>
              {(post.edited_times ?? 0) > 0 && " · Đã chỉnh sửa"}
            </p>
          </div>
        </div>

        {isAuthenticated && (
          <div className="relative">
            <button onClick={() => setMenuOpen(!menuOpen)} className="p-2 rounded-lg text-ui-textMuted hover:text-ui-text hover:bg-ui-hover transition" aria-label="Tùy chọn">
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 z-20 mt-1 w-52 rounded-xl border border-ui-border bg-ui-card p-1 text-xs shadow-2xl" onMouseLeave={() => setMenuOpen(false)}>
                {post.can_edit && (
                  <button onClick={() => { setMenuOpen(false); setModal("edit"); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 hover:bg-ui-hover"><Pencil className="w-3.5 h-3.5" /> Chỉnh sửa bài viết</button>
                )}
                {post.can_delete && (
                  <button onClick={handleDelete} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-ui-red hover:bg-ui-hover"><Trash2 className="w-3.5 h-3.5" /> Xóa bài viết</button>
                )}
                {!isOwner && (
                  <button onClick={() => { setMenuOpen(false); setModal("report"); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 hover:bg-ui-hover"><Flag className="w-3.5 h-3.5" /> Báo cáo bài viết</button>
                )}
                {!isOwner && (
                  <button onClick={handleBlock} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 hover:bg-ui-hover"><Ban className="w-3.5 h-3.5" /> Chặn {post.author?.username}</button>
                )}
                {isOwner && !post.can_edit && !post.can_delete && <p className="px-3 py-2 text-ui-textMuted">Bài tập đã có học viên nộp nên không thể sửa / xóa.</p>}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Nội dung bài đăng (kèm hashtag) - "Xem thêm" mở rộng, không thu gọn lại (Slide 30) */}
      {content && <p className="text-sm text-ui-text leading-relaxed mb-4 whitespace-pre-line break-words">
        {isLong && !expanded ? content.slice(0, PREVIEW_CHARS) + "…" : content}
        {isLong && !expanded && (
          <button onClick={() => setExpanded(true)} className="ml-1 text-xs font-semibold text-ui-accent hover:underline">Xem thêm</button>
        )}
      </p>}

      {!!post.image_urls?.length && (
        <div className={`mb-4 grid gap-2 ${post.image_urls.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
          {post.image_urls.map((url, index) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={url} src={mediaUrl(url)} loading="lazy" alt={`Ảnh bài viết ${index + 1}`}
              className="max-h-[480px] w-full rounded-xl border border-ui-divider bg-ui-subtle object-contain" />
          ))}
        </div>
      )}

      {/* Video đính kèm (góc trái / phải, video ghép nếu có) */}
      {(post.video_fused_url || post.video_left_url || post.video_right_url) && (
        <div className="mb-4 space-y-2 bg-ui-subtle p-2 rounded-xl border border-ui-divider">
          {post.video_fused_url && (
            <div className="bg-ui-card rounded-lg p-2 border border-ui-divider">
              <p className="text-[11px] font-semibold text-ui-textSecondary mb-1 flex items-center gap-1"><Video className="w-3.5 h-3.5 text-ui-green" /> Video ghép 2 góc quay</p>
              <PostVideo url={post.video_fused_url} label="Video ghép hai góc quay" />
            </div>
          )}
          <div className={`grid grid-cols-1 gap-2 ${post.video_left_url && post.video_right_url ? "sm:grid-cols-2" : ""}`}>
            {post.video_left_url && (
              <div className="bg-ui-card rounded-lg p-2 text-center border border-ui-divider">
                <p className="text-[11px] font-semibold text-ui-textSecondary mb-1 flex items-center justify-center gap-1">
                  <Video className="w-3.5 h-3.5 text-ui-accent" />
                  {post.is_exercise || post.submission_id || post.video_right_url ? "Góc Quay Trái" : "Video"}
                </p>
                <PostVideo url={post.video_left_url} poster={post.thumbnail_url}
                  label={post.is_exercise || post.submission_id || post.video_right_url ? "Video góc quay trái" : "Video bài viết"} />
              </div>
            )}
            {post.video_right_url && (
              <div className="bg-ui-card rounded-lg p-2 text-center border border-ui-divider">
                <p className="text-[11px] font-semibold text-ui-textSecondary mb-1 flex items-center justify-center gap-1"><Video className="w-3.5 h-3.5 text-indigo-700" /> Góc Quay Phải</p>
                <PostVideo url={post.video_right_url} label="Video góc quay phải" />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Đính kèm bài nộp điểm số nếu có */}
      {post.submission && (
        <div className="mb-4 bg-ui-subtle rounded-xl border border-ui-divider p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-ui-green border border-emerald-200 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-ui-text">
                Kết quả bài nộp: {post.submission.score !== null && post.submission.score !== undefined ? `${post.submission.score}/100 điểm` : "Đang xử lý"}
              </p>
              <p className="text-[11px] text-ui-textMuted line-clamp-1">
                {post.submission.feedback_text || "Được đánh giá bằng mô hình DTW & Pose 3D"}
              </p>
            </div>
          </div>
          <Link
            href={`/submissions/${post.submission.id}`}
            className="flex items-center gap-1.5 bg-ui-accentSoft hover:bg-ui-accent text-ui-accent hover:text-white border border-ui-accentBorder text-xs px-3 py-1.5 rounded-lg transition"
          >
            <Play className="w-3.5 h-3.5" />
            Xem Chi Tiết
          </Link>
        </div>
      )}

      {/* Tương tác: Thích, Bình luận, Nộp bài / Chia sẻ */}
      <div className="pt-3 border-t border-ui-divider flex items-center gap-6 text-xs text-ui-textMuted mb-3">
        <button
          onClick={handleLike}
          className={`flex items-center gap-1.5 transition ${isLiked ? "text-ui-red font-semibold" : "hover:text-ui-red"}`}
        >
          <Heart className={`w-4 h-4 ${isLiked ? "fill-rose-500 animate-like-pop" : ""}`} />
          <span>{likesCount} Yêu thích</span>
        </button>

        <button
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-1.5 hover:text-ui-accent transition"
        >
          <MessageSquare className="w-4 h-4" />
          <span>{comments.length} Bình luận</span>
        </button>

        {post.can_submit ? (
          <button
            onClick={() => requireLogin() && setModal("submit")}
            className="flex items-center gap-1.5 ml-auto bg-emerald-50 hover:bg-ui-green text-ui-green hover:text-white border border-emerald-200 px-3 py-1.5 rounded-lg font-semibold transition"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Nộp bài</span>
          </button>
        ) : (
          <button
            onClick={() => navigator.clipboard?.writeText(`${window.location.origin}/posts/${post.id}`)}
            className="flex items-center gap-1.5 hover:text-ui-text transition ml-auto"
            title="Sao chép liên kết bài viết"
          >
            <Share2 className="w-4 h-4" />
            <span>Chia sẻ</span>
          </button>
        )}
      </div>

      {error && (
        <div className="mb-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-ui-red text-xs">{error}</div>
      )}

      {/* Khu vực Bình luận (Bao gồm comment của AI Auto-Bot - Slide 8 & 42) */}
      {showComments && (
        <div className="mt-3 pt-3 border-t border-ui-divider space-y-2.5">
          {comments.map((cmt) => (
            <div
              key={cmt.id}
              className={`p-3 rounded-xl text-xs ${
                cmt.is_bot_evaluation
                  ? "bg-ui-accentSoft border border-ui-accentBorder text-ui-accent"
                  : "bg-ui-subtle border border-ui-divider text-ui-textSecondary"
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                {cmt.is_bot_evaluation ? (
                  <span className="inline-flex items-center gap-1 text-[10px] bg-ui-accentSoft text-ui-accent font-bold px-2 py-0.5 rounded-full border border-ui-accentBorder">
                    <Bot className="w-3 h-3" />
                    AI Auto-Scorer
                  </span>
                ) : (
                  <span className="font-semibold text-ui-text">
                    {cmt.user?.username || `User #${cmt.user_id}`}
                  </span>
                )}
                <span className="text-[10px] text-ui-textMuted">{formatDate(cmt.created_at)}</span>
              </div>
              <p className="whitespace-pre-line leading-relaxed break-words">{emojify(cmt.content)}</p>
              {cmt.detail_mistakes && (
                <button
                  onClick={() => setDetailHtml(cmt.detail_mistakes || null)}
                  className="mt-2 inline-flex items-center gap-1.5 bg-ui-accentSoft hover:bg-ui-accent text-ui-accent hover:text-white border border-ui-accentBorder px-2.5 py-1 rounded-lg font-semibold transition"
                >
                  <FileText className="w-3.5 h-3.5" /> Xem chi tiết lỗi
                </button>
              )}
              {cmt.is_bot_evaluation && cmt.score != null && (
                <>
                  <button
                    onClick={toggleSkeleton3D}
                    className="mt-2 ml-2 inline-flex items-center gap-1.5 bg-ui-accentSoft hover:bg-ui-accent text-ui-accent hover:text-white border border-ui-accentBorder px-2.5 py-1 rounded-lg font-semibold transition"
                  >
                    <Axis3d className="w-3.5 h-3.5" /> {skeletonUrl ? "Ẩn 3D" : "Xem 3D"}
                  </button>
                  <button
                    onClick={downloadResultZip}
                    className="mt-2 ml-2 inline-flex items-center gap-1.5 bg-ui-accentSoft hover:bg-ui-accent text-ui-accent hover:text-white border border-ui-accentBorder px-2.5 py-1 rounded-lg font-semibold transition"
                  >
                    <Download className="w-3.5 h-3.5" /> Tải kết quả (.zip)
                  </button>
                  {skeletonUrl && <div className="mt-3"><Skeleton3DViewer url={skeletonUrl} /></div>}
                </>
              )}
            </div>
          ))}

          {/* Ô nhập bình luận */}
          {isAuthenticated && (
            <form onSubmit={handleSendComment} className="flex gap-2 mt-2">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Viết bình luận hoặc trao đổi kỹ thuật... (gõ :) để chèn emoticon)"
                className="flex-1 bg-ui-subtle border border-ui-divider rounded-xl px-3.5 py-2 text-xs text-ui-text placeholder:text-ui-textMuted focus:outline-none focus:border-ui-accentHover"
              />
              <button
                type="submit"
                disabled={isSendingComment || !newComment.trim()}
                className="bg-ui-accent hover:bg-ui-accentHover disabled:opacity-50 text-white px-3.5 py-2 rounded-xl transition flex items-center justify-center shadow-md shadow-ui-accent/10"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>
      )}

      {/* Nộp bài (HV) / Sửa bài (video_indices) */}
      <VideoPostModal open={modal === "submit"} mode="submit" post={post as any} onClose={() => setModal(null)}
        onDone={(id) => router.push(`/posts/${id}`)} />
      <VideoPostModal open={modal === "edit"} mode="edit" post={post as any} onClose={() => setModal(null)} onDone={reload} />

      <Modal open={modal === "report"} onClose={() => setModal(null)} title="Báo cáo bài viết">
        <div className="space-y-2 text-sm">
          {REPORT_SUBJECTS.map((s) => (
            <label key={s} className="flex items-center gap-2"><input type="radio" checked={reportSubject === s} onChange={() => setReportSubject(s)} /> {s}</label>
          ))}
          <textarea className="input" rows={3} placeholder="Chi tiết (không bắt buộc)" value={reportDetails} onChange={(e) => setReportDetails(e.target.value)} />
          <button onClick={handleReport} className="btn-primary w-full">Gửi báo cáo</button>
        </div>
      </Modal>

      <Modal open={!!detailHtml} onClose={() => setDetailHtml(null)} title="Chi tiết lỗi động tác" wide>
        <ReportFrame html={detailHtml} />
        {post.submission_id && (
          <Link href={`/submissions/${post.submission_id}`} className="btn-primary mt-3 w-full">Xem video đối sánh HLV - HV</Link>
        )}
      </Modal>
    </div>
  );
};
