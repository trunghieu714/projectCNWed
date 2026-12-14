"use client";

import React, { useState, useEffect } from "react";
import { Play, Pause, RotateCcw, Award, AlertTriangle, CheckCircle, Video, Sliders } from "lucide-react";
import confetti from "canvas-confetti";
import { useDualSyncVideo } from "../../hooks/useDualSyncVideo";
import { FrameError } from "../../types/submission";
import { getVideoUrl } from "../../utils/media";

interface DualVideoPlayerProps {
  coachVideoUrl: string;
  studentVideoUrl: string;
  fusedVideoUrl?: string;
  posePreview?: React.ReactNode;
  score?: number;
  feedback?: string;
  warpingPath?: [number, number][];
  errors?: FrameError[];
  /** Báo giây hiện tại của video HV (để khung xương 3D đi theo video) */
  onTimeChange?: (seconds: number) => void;
}

export const DualVideoPlayer: React.FC<DualVideoPlayerProps> = ({
  coachVideoUrl,
  studentVideoUrl,
  fusedVideoUrl,
  posePreview,
  score,
  feedback,
  warpingPath,
  errors = [],
  onTimeChange,
}) => {
  const [viewMode, setViewMode] = useState<"dual" | "fused" | "pose">(posePreview ? "pose" : "dual");
  const {
    coachRef,
    studentRef,
    isPlaying,
    currentTime,
    duration,
    playbackRate,
    togglePlay,
    handleSeek,
    handleRestart,
    changePlaybackRate,
  } = useDualSyncVideo({
    warpingPath,
    fps: 30,
    enabled: viewMode === "dual",
  });

  useEffect(() => {
    onTimeChange?.(currentTime);
  }, [currentTime, onTimeChange]);

  // Bắn pháo hoa ăn mừng khi điểm cao
  useEffect(() => {
    if (score && score >= 85) {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
    }
  }, [score]);

  const formatTime = (timeInSec: number) => {
    const mins = Math.floor(timeInSec / 60);
    const secs = Math.floor(timeInSec % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const currentFrame = Math.round(currentTime * 30);
  const activeError = errors.find((err) => Math.abs(err.student_frame - currentFrame) <= 5);

  return (
    <div id="ket-qua-video" className="card mx-auto max-w-5xl scroll-mt-24 p-4 sm:p-6">
      {/* Header Điểm số & Chuyển chế độ xem */}
      <div className="flex flex-wrap justify-between items-center mb-6 pb-4 border-b border-ui-divider gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ui-text md:text-2xl">Đánh giá động tác và phân tích AI</h2>
          <p className="text-sm text-ui-textMuted mt-1">
            {viewMode === "pose"
              ? "Video gốc · Pose 2D · Xương 3D"
              : "Đồng bộ video bài nộp với video mẫu của HLV"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {(fusedVideoUrl || posePreview) && (
            <div className="flex flex-wrap bg-ui-hover p-1 rounded-lg border border-ui-border text-xs font-semibold">
              {posePreview && (
                <button
                  type="button"
                  aria-pressed={viewMode === "pose"}
                  onClick={() => setViewMode("pose")}
                  className={`px-3 py-1.5 rounded-md transition ${viewMode === "pose" ? "bg-ui-accent text-white" : "text-ui-textMuted hover:text-ui-text"}`}
                >
                  Ba khung
                </button>
              )}
              <button
                type="button"
                aria-pressed={viewMode === "dual"}
                onClick={() => setViewMode("dual")}
                className={`px-3 py-1.5 rounded-md transition ${viewMode === "dual" ? "bg-ui-accent text-white" : "text-ui-textMuted hover:text-ui-text"}`}
              >
                Song song (Dual)
              </button>
              {fusedVideoUrl && (
                <button
                  type="button"
                  aria-pressed={viewMode === "fused"}
                  onClick={() => setViewMode("fused")}
                  className={`px-3 py-1.5 rounded-md transition ${viewMode === "fused" ? "bg-ui-accent text-white" : "text-ui-textMuted hover:text-ui-text"}`}
                >
                  Ghép AI (Fused)
                </button>
              )}
            </div>
          )}

          {score !== undefined && (
            <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${
              score >= 80 ? "bg-emerald-50 text-ui-green border-emerald-200" :
              score >= 60 ? "bg-amber-50 text-ui-orange border-amber-200" :
              "bg-rose-50 text-ui-red border-rose-200"
            }`}>
              <Award className="w-6 h-6" />
              <div>
                <span className="text-2xl font-black">{score}</span>
                <span className="text-xs opacity-75">/100</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Vùng hiển thị Video */}
      {viewMode === "pose" ? posePreview : viewMode === "dual" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Video HLV Chuẩn */}
          <div className="relative rounded-xl overflow-hidden bg-black border border-ui-divider shadow-inner group">
            <div className="absolute top-3 left-3 z-10 bg-ui-green/95 text-white backdrop-blur-sm text-xs px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 shadow">
              <CheckCircle className="w-3.5 h-3.5" />
              HLV (Bài Mẫu)
            </div>
            <video
              ref={coachRef}
              src={getVideoUrl(coachVideoUrl)}
              className="w-full aspect-video object-cover"
              playsInline
            />
          </div>

          {/* Video Học Viên */}
          <div className="relative rounded-xl overflow-hidden bg-black border border-ui-divider shadow-inner group">
            <div className="absolute top-3 left-3 z-10 bg-ui-accent/95 text-white backdrop-blur-sm text-xs px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 shadow">
              <Video className="w-3.5 h-3.5" />
              Học Viên (Bài Nộp)
            </div>

            {/* Cảnh báo lỗi trực tiếp trên khung hình */}
            {activeError && (
              <div className="absolute top-3 right-3 z-10 bg-rose-600/90 backdrop-blur-sm text-xs px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 text-white animate-pulse">
                <AlertTriangle className="w-3.5 h-3.5" />
                Lệch {activeError.max_angle_error}°
              </div>
            )}

            <video
              ref={studentRef}
              src={getVideoUrl(studentVideoUrl)}
              className={`w-full aspect-video object-cover ${activeError ? "ring-2 ring-rose-500" : ""}`}
              playsInline
            />
          </div>
        </div>
      ) : (
        /* Video Fused AI Render */
        <div className="rounded-xl overflow-hidden bg-black border border-ui-divider">
          <video
            src={getVideoUrl(fusedVideoUrl)}
            controls
            autoPlay
            className="w-full aspect-[2/1] object-contain mx-auto"
          />
        </div>
      )}

      {/* Điều khiển đồng bộ & Scrub Bar */}
      {viewMode === "dual" && (
        <div className="mt-6 bg-ui-subtle p-4 rounded-xl border border-ui-divider">
          {/* Thanh trượt thời gian (Scrubber) */}
          <div className="flex items-center gap-3">
            <span className="text-xs text-ui-textMuted font-mono w-10 text-right">
              {formatTime(currentTime)}
            </span>
            <div className="relative flex-1 flex items-center">
              <input
                type="range"
                min="0"
                max={duration || 100}
                step="0.05"
                value={currentTime}
                onChange={(e) => handleSeek(parseFloat(e.target.value))}
                className="w-full h-2 bg-ui-divider rounded-lg appearance-none cursor-pointer accent-ui-accent"
              />
            </div>
            <span className="text-xs text-ui-textMuted font-mono w-10">
              {formatTime(duration)}
            </span>
          </div>

          {/* Các nút bấm điều khiển */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-3">
              <button
                onClick={togglePlay}
                className="btn-primary px-5"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
                <span>{isPlaying ? "Tạm dừng" : "Phát đồng bộ"}</span>
              </button>
              <button
                onClick={handleRestart}
                className="p-2 rounded-xl bg-ui-hover hover:bg-ui-divider active:scale-95 transition text-ui-textSecondary"
                title="Xem lại từ đầu"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {/* Bộ chọn tốc độ phát */}
            <div className="flex items-center gap-2 bg-ui-hover px-3 py-1.5 rounded-lg border border-ui-border text-xs">
              <Sliders className="w-3.5 h-3.5 text-ui-textMuted" />
              <span className="text-ui-textMuted">Tốc độ:</span>
              {[0.5, 0.75, 1, 1.25].map((rate) => (
                <button
                  key={rate}
                  onClick={() => changePlaybackRate(rate)}
                  className={`px-1.5 py-0.5 rounded transition ${playbackRate === rate ? "bg-ui-accent text-white font-bold" : "text-ui-textMuted hover:text-ui-text"}`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Nhận xét AI & Bảng chi tiết lỗi góc khớp */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 p-4 rounded-xl bg-ui-subtle border border-ui-divider">
          <h4 className="font-semibold text-sm text-ui-text mb-2 flex items-center gap-2">
            <Award className="w-4 h-4 text-ui-accent" />
            Nhận xét chi tiết từ AI Motion Coach:
          </h4>
          <p className="text-ui-textSecondary text-sm leading-relaxed whitespace-pre-line">
            {feedback || "Chưa có nhận xét. Bài tập đang trong hàng đợi xử lý."}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-ui-subtle border border-ui-divider">
          <h4 className="font-semibold text-sm text-ui-text mb-2 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-ui-orange" />
            Thời điểm sai lệch ({errors.length}):
          </h4>
          <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1 text-xs">
            {errors.length === 0 ? (
              <p className="text-ui-green">Không có sai lệch đáng kể! Động tác chuẩn.</p>
            ) : (
              errors.map((err, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSeek(err.student_frame / 30)}
                  className="w-full text-left p-1.5 rounded bg-ui-hover hover:bg-ui-divider transition flex justify-between items-center text-ui-textSecondary"
                >
                  <span>Frame {err.student_frame} ({formatTime(err.student_frame / 30)})</span>
                  <span className="text-ui-red font-semibold">+{err.max_angle_error}°</span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
