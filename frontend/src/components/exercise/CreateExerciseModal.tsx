"use client";

import React, { useState, useRef } from "react";
import { X, Video, Plus, AlertCircle, CheckCircle2, Loader2, Dumbbell } from "lucide-react";
import { exerciseService } from "../../services/apiClient";

interface CreateExerciseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  courseId?: number;
}

export const CreateExerciseModal: React.FC<CreateExerciseModalProps> = ({ isOpen, onClose, onSuccess, courseId }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("military");
  const [description, setDescription] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoFile) {
      setErrorMessage("Vui lòng tải lên video bài mẫu chuẩn của HLV.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("category", category);
      formData.append("description", description);
      formData.append("file", videoFile);
      if (courseId) formData.append("course_id", String(courseId));

      await exerciseService.createExercise(formData);
      onSuccess();
      onClose();
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      setErrorMessage(typeof detail === "object" ? detail.message : detail || "Đăng bài tập thất bại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ui-overlay backdrop-blur-sm animate-fade-in text-ui-text">
      <div className="card relative max-h-[90dvh] w-full max-w-lg overflow-y-auto p-6 shadow-pop">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-ui-textMuted hover:text-ui-text p-1 hover:bg-ui-hover rounded-full transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="p-3 bg-ui-accentSoft rounded-2xl text-ui-accent">
            <Dumbbell className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Thêm Bài Tập Mẫu Chuẩn (HLV)</h2>
            <p className="text-xs text-ui-textMuted">Tải lên video hướng dẫn mẫu để học viên luyện tập và đối sánh</p>
          </div>
        </div>

        {errorMessage && (
          <div className="mb-4 flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 rounded-xl text-ui-red text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ui-textSecondary mb-1">Tên bài tập động tác *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Động tác Quay Phải Chuẩn"
              className="w-full bg-ui-subtle border border-ui-divider rounded-xl px-3.5 py-2.5 text-xs text-ui-text focus:outline-none focus:border-ui-accentHover"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ui-textSecondary mb-1">Chủ đề huấn luyện *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-ui-subtle border border-ui-divider rounded-xl px-3.5 py-2.5 text-xs text-ui-text focus:outline-none focus:border-ui-accentHover"
            >
              <option value="military">Điều lệnh Quân sự</option>
              <option value="sword_dance">Múa kiếm cổ phong</option>
              <option value="artistic_dance">Vũ đạo nghệ thuật</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ui-textSecondary mb-1">Mô tả và lưu ý kỹ thuật</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả các góc độ khuỷu tay, tư thế chân và biên độ cần đạt..."
              className="w-full bg-ui-subtle border border-ui-divider rounded-xl px-3.5 py-2.5 text-xs text-ui-text focus:outline-none focus:border-ui-accentHover resize-none h-20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ui-textSecondary mb-1">Video bài mẫu chuẩn của HLV *</label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition flex flex-col items-center justify-center min-h-[110px] ${
                videoFile ? "border-emerald-500 bg-emerald-50" : "border-ui-border hover:border-ui-accentHover bg-ui-subtle"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <Video className={`w-6 h-6 mb-1.5 ${videoFile ? "text-ui-green" : "text-ui-textMuted"}`} />
              <span className="text-xs font-semibold text-ui-text">
                {videoFile ? videoFile.name : "Nhấp để chọn file video mẫu (MP4, AVI, MOV)"}
              </span>
              <span className="text-[10px] text-ui-textMuted mt-1">Dung lượng tối đa 100MB</span>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 bg-ui-hover hover:bg-ui-divider text-ui-textSecondary text-xs font-semibold py-2.5 rounded-xl transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !title || !videoFile}
              className="flex-1 flex items-center justify-center gap-2 bg-ui-accent hover:bg-ui-accentHover disabled:opacity-50 text-white text-xs font-semibold py-2.5 rounded-xl transition shadow-md shadow-ui-accent/10"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang tải lên...
                </>
              ) : (
                "Đăng Bài Mẫu"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
