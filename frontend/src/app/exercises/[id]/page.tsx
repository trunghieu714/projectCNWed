"use client";

import React, { Suspense, useState, useEffect } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { isAxiosError } from "axios";
import { ArrowLeft, Play, UploadCloud, Shield, CheckCircle2, User, Clock, Users, ChevronRight, History } from "lucide-react";
import { Exercise } from "../../../types/exercise";
import { SubmissionResponse } from "../../../types/submission";
import { exerciseService, submissionService } from "../../../services/apiClient";
import { VideoUploadModal } from "../../../components/exercise/VideoUploadModal";
import { useAuth } from "../../../hooks/useAuth";
import { getVideoUrl } from "../../../utils/media";

const submissionStatusLabels: Record<SubmissionResponse["status"], string> = {
  PENDING: "Chờ chấm",
  PROCESSING: "Đang chấm",
  COMPLETED: "Đã chấm",
  FAILED: "Chấm thất bại",
};

export default function ExerciseDetailPage() {
  return (
    <Suspense fallback={<div className="max-w-5xl mx-auto px-4 py-16 text-center text-ui-textMuted">Đang tải bài tập...</div>}>
      <ExerciseDetailContent />
    </Suspense>
  );
}

function ExerciseDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const exerciseId = Number(params?.id);
  const { isCoach, isAuthenticated, isLoading: isCheckingSession, openAuth, session } = useAuth();
  const showHistory = !isCoach && searchParams.get("tab") === "history";

  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isUploadOpen, setIsUploadOpen] = useState<boolean>(false);
  const [denied, setDenied] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState(false);

  useEffect(() => {
    if (!exerciseId || isCheckingSession) return;
    let active = true;
    setIsLoading(true);
    setDenied(false);
    setExercise(null);
    setSubmissions([]);
    setIsLoadingHistory(true);
    setHistoryError(false);

    // 1. Lấy thông tin bài tập
    exerciseService
      .getExerciseById(exerciseId)
      .then((data) => {
        if (active) setExercise(data);
      })
      .catch((error: unknown) => {
        if (active) setDenied(isAxiosError(error) && error.response?.status === 403);
      })
      .finally(() => { if (active) setIsLoading(false); });

    // 2. Tải danh sách bài nộp theo vai trò
    if (isCoach) {
      submissionService
        .getExerciseSubmissions(exerciseId)
        .then((subs) => { if (active) setSubmissions(subs); })
        .catch(() => { if (active) setSubmissions([]); });
    } else if (isAuthenticated) {
      submissionService
        .getMyHistory(exerciseId)
        .then((subs) => { if (active) setSubmissions(subs); })
        .catch(() => { if (active) setHistoryError(true); })
        .finally(() => { if (active) setIsLoadingHistory(false); });
    } else {
      setSubmissions([]);
      setIsLoadingHistory(false);
    }
    return () => { active = false; };
  }, [exerciseId, isCoach, isAuthenticated, isCheckingSession, session?.user_id]);

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-ui-textMuted">
        Đang tải thông tin bài tập...
      </div>
    );
  }

  if (!exercise) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-ui-textMuted">
        <p>{denied ? "Bạn cần được duyệt vào lớp để xem bài tập." : "Không tìm thấy bài tập yêu cầu."}</p>
        {denied && <Link href="/courses" className="btn-secondary mt-4">Xem danh sách lớp</Link>}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Nút Quay lại */}
      <Link
        href={exercise.course_id ? `/courses/${exercise.course_id}` : "/courses"}
        className="inline-flex items-center gap-2 text-xs font-semibold text-ui-textMuted hover:text-ui-text transition"
      >
        <ArrowLeft className="w-4 h-4" />
        {exercise.course_id ? "Quay lại bài mẫu của lớp" : "Quay lại danh sách lớp"}
      </Link>

      {/* Header Bài tập - Phân biệt quyền rõ ràng */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-ui-divider">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="bg-ui-accentSoft text-ui-accent border border-ui-accentBorder text-xs px-2.5 py-0.5 rounded-full font-semibold uppercase">
              {exercise.category}
            </span>
          </div>
          <h1 className="text-3xl font-black text-ui-text">{exercise.title}</h1>
        </div>

        {/* Action Button Phân Biệt Theo Quyền */}
        {!isCoach && (
          <button
            onClick={() => isAuthenticated ? setIsUploadOpen(true) : openAuth("Đăng nhập để nộp bài tập.")}
            className="flex items-center justify-center gap-2 bg-ui-green hover:bg-ui-greenHover text-white font-semibold px-6 py-3 rounded-2xl shadow-lg shadow-emerald-500/25 transition active:scale-95 text-sm"
          >
            <UploadCloud className="w-4 h-4" />
            Nộp Bài Tập Để Chấm Điểm
          </button>
        )}
      </div>

      {!isCoach && (
        <nav aria-label="Nội dung bài tập" className="flex flex-wrap gap-2 border-b border-ui-divider pb-3">
          <Link href={`/exercises/${exerciseId}`} scroll={false} aria-current={!showHistory ? "page" : undefined}
            className={!showHistory ? "btn-primary" : "btn-secondary"}>
            <Play className="w-4 h-4" aria-hidden="true" /> Xem mẫu
          </Link>
          <Link href={`/exercises/${exerciseId}?tab=history`} scroll={false} aria-current={showHistory ? "page" : undefined}
            className={showHistory ? "btn-primary" : "btn-secondary"}>
            <History className="w-4 h-4" aria-hidden="true" /> Lịch sử nộp bài
          </Link>
        </nav>
      )}

      {!showHistory && (
        <section className="space-y-8" aria-label="Video và hướng dẫn bài mẫu">
          {/* Video HLV Mẫu */}
          <div className="rounded-2xl overflow-hidden bg-black border border-ui-divider shadow-2xl">
            <div className="flex items-center gap-2 bg-ui-subtle px-4 py-2.5 border-b border-ui-divider">
              <span className="bg-ui-green/95 text-white text-xs font-bold px-3 py-1 rounded-lg flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5 fill-white" />
                Video Bài Mẫu Của Huấn Luyện Viên
              </span>
            </div>
            <video
              src={getVideoUrl(exercise.coach_video_url)}
              controls
              playsInline
              className="mx-auto block max-h-[70vh] w-full object-contain"
            />
          </div>

          {/* Hướng dẫn chi tiết & Tiêu chí kỹ thuật */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-ui-card rounded-2xl border border-ui-divider p-6 space-y-4">
              <h3 className="text-lg font-bold text-ui-text">Yêu Cầu & Hướng Dẫn Kỹ Thuật</h3>
              <p className="text-ui-textSecondary text-sm leading-relaxed whitespace-pre-line">
                {exercise.description}
              </p>

              <div className="pt-4 border-t border-ui-divider space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-ui-textMuted">
                  Các điểm trọng tâm AI sẽ đánh giá qua FastDTW:
                </h4>
                <ul className="space-y-1.5 text-xs text-ui-textSecondary">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-ui-green shrink-0" />
                    Độ chuẩn xác góc khuỷu tay so với thân người (sai lệch cho phép ±15°).
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-ui-green shrink-0" />
                    Độ thẳng của cột sống và cân bằng trọng tâm hai vai.
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-ui-green shrink-0" />
                    Nhịp điệu dứt khoát khớp với đường cong thời gian DTW của video mẫu.
                  </li>
                </ul>
              </div>
            </div>

            <div className="bg-ui-card rounded-2xl border border-ui-divider p-6 space-y-4 text-xs text-ui-textMuted">
              <h3 className="text-base font-bold text-ui-text">Thông Tin Bài Tập</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-ui-accent" />
                  <span>Người tạo: Huấn luyện viên #{exercise.created_by}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-ui-green" />
                  <span>Cập nhật: {new Date(exercise.created_at).toLocaleDateString("vi-VN")}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-purple-800" />
                  <span>Chuẩn dữ liệu: GVHMR 3D Pose</span>
                </div>
              </div>
            </div>
          </div>

        </section>
      )}

      {/* ================= PHẦN DÀNH CHO HUẤN LUYỆN VIÊN: DANH SÁCH BÀI NỘP CỦA HỌC VIÊN ================= */}
      {isCoach && (
        <div className="space-y-4 pt-6 border-t border-ui-divider">
          <h3 className="text-xl font-bold text-ui-text">
            Bài nộp của học viên ({submissions.length})
          </h3>

          {submissions.length === 0 ? (
            <div className="bg-ui-card rounded-2xl border border-ui-divider p-8 text-center text-ui-textMuted">
              <Users className="w-10 h-10 mx-auto mb-2 opacity-30 text-ui-orange" />
              <p className="text-sm font-semibold text-ui-textSecondary">Chưa có bài nộp nào từ học viên cho bài tập này</p>
              <p className="text-xs text-ui-textMuted mt-1">Khi học viên nộp video, kết quả chấm điểm AI sẽ tự động xuất hiện tại đây.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {submissions.map((sub) => {
                const studentName = sub.student?.full_name || sub.student?.username || `Học viên #${sub.student_id}`;
                const isPassed = (sub.score || 0) >= 70;
                return (
                  <div
                    key={sub.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-ui-card border border-ui-divider hover:border-ui-border transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-ui-hover border border-ui-border flex items-center justify-center font-bold text-ui-text">
                        {studentName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-ui-text text-sm flex items-center gap-2">
                          <span>{studentName}</span>
                          <span className="text-[11px] text-ui-textMuted font-normal">
                            (Nộp: {new Date(sub.created_at).toLocaleString("vi-VN")})
                          </span>
                        </div>
                        <p className="text-xs text-ui-textMuted line-clamp-1 mt-0.5">
                          {sub.feedback_text || "Đang được hệ thống phân tích..."}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      {sub.score !== undefined && sub.score !== null ? (
                        <div className="text-right">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-xs font-black ${
                              isPassed
                                ? "bg-emerald-50 text-ui-green border border-emerald-200"
                                : "bg-amber-50 text-ui-orange border border-amber-200"
                            }`}
                          >
                            {sub.score} / 100 ĐIỂM
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-ui-textMuted bg-ui-hover px-2.5 py-1 rounded-md">
                          {sub.status}
                        </span>
                      )}

                      <Link
                        href={`/submissions/${sub.id}`}
                        className="flex items-center gap-1.5 bg-ui-accentSoft hover:bg-ui-accent border border-ui-accentBorder text-ui-accent hover:text-white text-xs font-semibold py-2 px-3.5 rounded-xl transition"
                      >
                        <span>Xem Chi Tiết AI</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= PHẦN DÀNH CHO HỌC VIÊN: LỊCH SỬ NỘP BÀI CỦA BẠN ================= */}
      {showHistory && (
        <div className="space-y-4 pt-6 border-t border-ui-divider">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-ui-text flex items-center gap-2">
              <History className="w-4 h-4 text-ui-green" />
              Lịch sử nộp bài của bạn{!isLoadingHistory && !historyError && ` (${submissions.length})`}
            </h3>
          </div>

          {isLoadingHistory ? (
            <p role="status" className="card p-6 text-center text-sm text-ui-textMuted">Đang tải lịch sử nộp bài...</p>
          ) : historyError ? (
            <p role="alert" className="card p-6 text-center text-sm text-ui-red">Không tải được lịch sử nộp bài. Vui lòng tải lại trang.</p>
          ) : submissions.length === 0 ? (
            <div className="bg-ui-card rounded-2xl border border-ui-divider p-6 text-center text-ui-textMuted">
              <p className="text-xs text-ui-textMuted">Bạn chưa nộp bài lần nào cho bài tập này. Hãy nhấn nút &quot;Nộp Bài Tập Để Chấm Điểm&quot; ở trên!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {submissions.map((sub, idx) => (
                <div
                  key={sub.id}
                  className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between p-4 rounded-2xl bg-ui-card border border-ui-divider"
                >
                  <div>
                    <span className="text-xs font-bold text-ui-text">Lần nộp #{submissions.length - idx}</span>
                    <span className="text-xs text-ui-textMuted ml-2">
                      ({new Date(sub.created_at).toLocaleString("vi-VN")})
                    </span>
                    <p className="text-xs text-ui-textMuted mt-1">{sub.feedback_text}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${sub.status === "FAILED" ? "bg-rose-50 text-ui-red" : "bg-ui-hover text-ui-textSecondary"}`}>
                      {submissionStatusLabels[sub.status]}
                    </span>
                    {sub.score !== undefined && sub.score !== null && (
                      <span className="font-bold text-sm text-ui-green bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl">
                        {sub.score} điểm
                      </span>
                    )}
                    <Link
                      href={`/submissions/${sub.id}`}
                      className="text-xs text-ui-accent hover:text-ui-accent font-semibold"
                    >
                      Xem video & đối sánh &rarr;
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal Nộp Bài Tập */}
      <VideoUploadModal
        exercise={exercise}
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
      />
    </div>
  );
}
