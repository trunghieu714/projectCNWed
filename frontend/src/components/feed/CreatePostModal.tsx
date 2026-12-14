"use client";

import React, { useState } from "react";
import { X, Send, Sparkles, Loader2 } from "lucide-react";
import { postService } from "../../services/apiClient";
import { Post } from "../../types/post";

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPostCreated: (post: Post) => void;
  defaultSubmissionId?: number;
}

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  isOpen,
  onClose,
  onPostCreated,
  defaultSubmissionId,
}) => {
  const [content, setContent] = useState<string>("");
  const [submissionId, setSubmissionId] = useState<number | undefined>(defaultSubmissionId);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const created = await postService.createPost({
        content: content.trim(),
        submission_id: submissionId,
      });
      onPostCreated(created);
      setContent("");
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Không thể đăng bài. Vui lòng thử lại sau.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ui-overlay backdrop-blur-sm animate-in fade-in duration-200">
      <div role="dialog" aria-modal="true" aria-label="Đăng lên Bảng tin" className="card relative max-h-[90dvh] w-full max-w-lg overflow-y-auto p-6 shadow-pop">
        <button
          onClick={onClose}
          aria-label="Đóng cửa sổ đăng bài"
          className="absolute top-5 right-5 p-2 rounded-xl bg-ui-hover text-ui-textMuted hover:text-ui-text transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-ui-accentSoft text-ui-accent border border-ui-accentBorder flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold">Đăng lên Bảng tin</h3>
            <p className="text-xs text-ui-textMuted">Chia sẻ kinh nghiệm luyện tập, động tác hay thành tích</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-ui-red text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <textarea
            aria-label="Nội dung bài viết"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={4}
            placeholder="Hôm nay bạn đã luyện tập bài gì? Cảm nhận về góc khớp và nhịp động tác ra sao?..."
            className="w-full bg-ui-subtle border border-ui-border rounded-2xl p-4 text-sm text-ui-text placeholder:text-ui-textMuted focus:outline-none focus:border-ui-accentHover transition resize-none"
            required
          />

          {submissionId && (
            <div className="mt-3 p-2.5 rounded-xl bg-ui-accentSoft border border-ui-accentBorder text-xs text-ui-accent flex items-center justify-between">
              <span>Đính kèm kết quả bài nộp #{submissionId}</span>
              <button
                type="button"
                onClick={() => setSubmissionId(undefined)}
                className="text-ui-textMuted hover:text-ui-text"
              >
                Gỡ
              </button>
            </div>
          )}

          <div className="mt-5 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-ui-textMuted hover:text-ui-text transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !content.trim()}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-ui-accent hover:bg-ui-accentHover disabled:opacity-50 text-white text-xs font-semibold transition shadow-lg shadow-ui-accent/10"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang đăng...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Đăng Bài
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
