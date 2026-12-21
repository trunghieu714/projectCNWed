"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Share2, Loader2, AlertCircle, RefreshCw, CheckCircle2, Axis3d, TrendingDown } from "lucide-react";
import { DeductionStep, SubmissionResponse } from "../../../types/submission";
import { submissionService } from "../../../services/apiClient";
import { mediaUrl } from "../../../services/api";
import { Skeleton3DViewer } from "../../../components/player/Skeleton3DViewer";
import { DualVideoPlayer } from "../../../components/player/DualVideoPlayer";
import { PosePreviewPlayer } from "../../../components/player/PosePreviewPlayer";
import { CreatePostModal } from "../../../components/feed/CreatePostModal";
import { useAuth } from "../../../hooks/useAuth";

export default function SubmissionResultPage() {
  const params = useParams();
  const router = useRouter();
  const submissionId = Number(params?.id);
  const { isAuthenticated, isLoading: isCheckingSession, openAuth, tokenData } = useAuth();

  const [submission, setSubmission] = useState<SubmissionResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);
  const [videoTime, setVideoTime] = useState<number | undefined>(undefined);

  const fetchSubmission = async () => {
    if (!submissionId) return;
    try {
      const data = await submissionService.getSubmission(submissionId);
      setSubmission(data);
    } catch {
      setSubmission(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setSubmission(null);
      setIsLoading(true);
    }
    if (!isCheckingSession && isAuthenticated) fetchSubmission();
  }, [submissionId, isAuthenticated, isCheckingSession]);

  // Tự động polling kiểm tra trạng thái nếu đang PENDING hoặc PROCESSING
  useEffect(() => {
    if (!isAuthenticated || !submission) return;
    if (submission.status === "PENDING" || submission.status === "PROCESSING") {
      const interval = setInterval(() => {
        fetchSubmission();
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [submission?.status, submissionId, isAuthenticated]);

  if (!isCheckingSession && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="card p-6">
          <h1 className="text-xl font-bold">Kết quả chấm điểm</h1>
          <button type="button" className="btn-primary mt-4" onClick={() => openAuth()}>Đăng nhập để xem kết quả</button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-ui-textMuted space-y-4">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-ui-accent" />
        <p className="text-sm">Đang tải kết quả đánh giá bài nộp #{submissionId}...</p>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-ui-textMuted space-y-4">
        <AlertCircle className="w-10 h-10 mx-auto text-ui-red" />
        <p className="text-base text-ui-text">Không tìm thấy thông tin bài nộp này.</p>
        <Link href="/courses" className="text-xs text-ui-accent underline">
          Quay lại danh sách lớp
        </Link>
      </div>
    );
  }

  const isOwnSubmission = tokenData?.user_id === submission.student_id;
  const exerciseUrl = `/exercises/${submission.exercise_id}`;
  const historyUrl = `${exerciseUrl}?tab=history`;

  // Nếu bài nộp đang được Celery Worker xử lý
  if (submission.status === "PENDING" || submission.status === "PROCESSING") {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-ui-accentSoft text-ui-accent border border-ui-accentBorder flex items-center justify-center mx-auto animate-pulse">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-ui-text">AI Đang Phân Tích Động Tác</h2>
          <p className="text-xs text-ui-textMuted max-w-md mx-auto leading-relaxed">
            Hệ thống đang dựng video phân tích và chấm bài. Trang sẽ tự cập nhật khi có kết quả.
          </p>
        </div>
        <button
          onClick={fetchSubmission}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ui-hover hover:bg-ui-divider text-xs text-ui-text font-semibold transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Kiểm tra ngay
        </button>
        {isOwnSubmission && (
          <div><Link href={historyUrl} className="text-sm font-semibold text-ui-accent">Quay lại lịch sử nộp bài</Link></div>
        )}
      </div>
    );
  }

  const angles = submission.pose_preview_angles ?? [];
  const posePreview = angles.length > 0 ? (
    <section aria-label="Phân tích ba khung" className="space-y-3 text-left">
      {angles.map((angle, index) => (
        <PosePreviewPlayer key={`${submission.id}:${angle}`} submissionId={submission.id}
          angle={angle} showAngle={angles.length > 1} autoLoad={index === 0} />
      ))}
    </section>
  ) : null;

  // Nếu xử lý thất bại
  if (submission.status === "FAILED") {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 text-ui-red border border-rose-200 flex items-center justify-center mx-auto">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-ui-text">Xử Lý Thất Bại</h2>
        <p className="text-xs text-ui-red bg-rose-50 border border-rose-200 p-3 rounded-xl">
          Lỗi: {submission.error_message || "Video không phát hiện được dáng người hoặc định dạng lỗi."}
        </p>
        <Link
          href={exerciseUrl}
          className="inline-block bg-ui-accent hover:bg-ui-accentHover text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition"
        >
          Thử nộp lại video khác
        </Link>
        {isOwnSubmission && (
          <div><Link href={historyUrl} className="text-sm font-semibold text-ui-accent">Quay lại lịch sử nộp bài</Link></div>
        )}
        {posePreview}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Nav & Share CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-ui-divider">
        <Link
          href={isOwnSubmission ? historyUrl : exerciseUrl}
          className="inline-flex items-center gap-2 text-xs font-semibold text-ui-textMuted hover:text-ui-text transition"
        >
          <ArrowLeft className="w-4 h-4" />
          {isOwnSubmission ? "Quay lại lịch sử nộp bài" : "Quay lại bài tập"}
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          {submission.report_html_url && (
            <a
              href={mediaUrl(submission.report_html_url)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-ui-accentBorder bg-ui-accentSoft hover:bg-ui-accent text-ui-accent hover:text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition active:scale-95"
            >
              <Axis3d className="w-4 h-4" />
              Xem khung xương 3D & chi tiết lỗi
            </a>
          )}
          {isOwnSubmission && <button
            onClick={() => setIsShareModalOpen(true)}
            className="btn-primary"
          >
            <Share2 className="w-4 h-4" />
            Chia sẻ lên Bảng tin lớp
          </button>}
        </div>
      </div>

      {/* Dual Synchronized Video Player */}
      <DualVideoPlayer
        key={submission.id}
        coachVideoUrl={submission.coach_video_url || "storage/coach_samples/coach_1_sample_coach.mp4"}
        studentVideoUrl={submission.student_video_url}
        fusedVideoUrl={submission.fused_video_url}
        posePreview={posePreview}
        score={submission.score}
        feedback={submission.feedback_text}
        warpingPath={submission.warping_path}
        errors={submission.errors}
        onTimeChange={setVideoTime}
      />

      {/* Khung xương 3D HLV - HV đi theo video phía trên: phát / tua video thì khung xương nhảy tới đúng thời điểm */}
      {submission.report_html_url && (
        <section className="max-w-5xl mx-auto space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-lg font-bold text-ui-text">Khung xương 3D – so sánh HLV & học viên</h3>
            <p className="text-xs text-ui-textMuted">
              Đồng bộ trong chế độ Song song · kéo để xoay · xanh dương = HLV, xanh lá = học viên, đỏ = khớp lệch
            </p>
          </div>
          <Skeleton3DViewer url={submission.report_html_url.replace(/report\.html$/, "skeleton3d.json")} time={videoTime} />
        </section>
      )}

      {/* Phân tích nguyên nhân lỗi & Bảng trừ điểm từng bước từ 100 điểm */}
      {(() => {
        let deductions: DeductionStep[] = [];
        try {
          const parsed = submission.result_json ? JSON.parse(submission.result_json) : null;
          const sides = parsed?.sides ? Object.values(parsed.sides) as any[] : [];
          deductions = sides.find((s) => Array.isArray(s?.deductions) && s.deductions.length > 0)?.deductions || [];
        } catch {
          deductions = [];
        }
        if (deductions.length === 0) return null;
        return (
          <section className="card max-w-5xl mx-auto p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-ui-divider">
              <div className="flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-ui-red" />
                <h3 className="text-lg font-bold text-ui-text">
                  Phân tích nguyên nhân lỗi &amp; Trừ điểm từng bước
                </h3>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-ui-subtle border border-ui-divider text-ui-textSecondary">
                Khởi điểm: <strong className="text-ui-text">100.0</strong> → Kết quả: <strong className="text-ui-accent">{submission.score ?? 0}/100</strong>
              </span>
            </div>

            <div className="space-y-3">
              {deductions.map((item) => (
                <div
                  key={item.step}
                  className="p-4 rounded-xl bg-ui-subtle border border-ui-divider space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-ui-hover text-ui-text">
                        Bước {item.step}
                      </span>
                      <span className="font-bold text-sm text-ui-text">{item.title}</span>
                      {item.worst_joints?.map((j) => (
                        <span
                          key={j}
                          className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-ui-red border border-rose-200"
                        >
                          {j}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <span className="text-ui-red bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg">
                        -{item.deduction} điểm
                      </span>
                      <span className="text-ui-textSecondary">
                        ({item.score_before} → <strong className="text-ui-text">{item.score_after}</strong>/100)
                      </span>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-ui-textSecondary leading-relaxed">
                    {item.reason}
                  </p>
                  <div className="w-full h-1.5 bg-ui-hover rounded-full overflow-hidden">
                    <div
                      className="h-full bg-ui-accent transition-all"
                      style={{ width: `${Math.max(0, Math.min(100, item.score_after))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })()}

      <CreatePostModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        defaultSubmissionId={submission.id}
        onPostCreated={(post) => {
          router.push(post.internal_course_id ? `/courses/${post.internal_course_id}?tab=feed` : "/feed");
        }}
      />
    </div>
  );
}
