"use client";

import React, { useEffect, useState } from "react";
import { X, Send, Sparkles, Loader2, ImagePlus, Video } from "lucide-react";
import { postService } from "../../services/apiClient";
import { Post } from "../../types/post";
import { MAX_VIDEO_MB, videoError } from "../../lib/validation";

const MAX_IMAGES = 4;
const IMAGE_LIMIT_MB = 5;
const IMAGE_ACCEPT = ".jpg,.jpeg,.png,.webp,.gif";
const VIDEO_ACCEPT = ".mp4,.avi,.mov,.mkv,.webm";

function AttachmentPreview({ file, isVideo, onRemove, disabled }: {
  file: File;
  isVideo?: boolean;
  onRemove: () => void;
  disabled: boolean;
}) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return (
    <div className="relative overflow-hidden rounded-lg border border-ui-divider bg-ui-subtle">
      {url && (isVideo ? (
        <video src={url} controls playsInline preload="metadata" className="aspect-video w-full bg-black object-contain" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={file.name} className="aspect-square w-full object-cover" />
      ))}
      <button type="button" disabled={disabled} onClick={onRemove} aria-label={`Gỡ ${file.name}`}
        className="absolute right-2 top-2 rounded-full bg-ui-card p-1.5 text-ui-text shadow-card disabled:opacity-50">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPostCreated: (post: Post) => void;
  defaultSubmissionId?: number;
  courseId?: number;
}

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  isOpen,
  onClose,
  onPostCreated,
  defaultSubmissionId,
  courseId,
}) => {
  const [content, setContent] = useState<string>("");
  const [submissionId, setSubmissionId] = useState<number | undefined>(defaultSubmissionId);
  const [images, setImages] = useState<File[]>([]);
  const [video, setVideo] = useState<File>();
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const title = courseId || defaultSubmissionId ? "Đăng lên Bảng tin lớp" : "Đăng lên Bảng tin";
  const hasMedia = images.length > 0 || Boolean(video);
  const canPost = Boolean(content.trim() || hasMedia || submissionId);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canPost || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      if (video) {
        const validationError = videoError(video);
        if (validationError) {
          setError(validationError);
          return;
        }
      }
      const input = {
        content: content.trim(),
        submission_id: submissionId,
        course_id: courseId,
      };
      const created = hasMedia ? await postService.createPostWithMedia(input, images, video) : await postService.createPost(input);
      onPostCreated(created);
      setContent("");
      setImages([]);
      setVideo(undefined);
      onClose();
    } catch (err: any) {
      const data = err.response?.data;
      const detail = data?.detail;
      setError(typeof detail === "string" ? detail : detail?.message || data?.message || "Không thể đăng bài. Vui lòng thử lại sau.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ui-overlay backdrop-blur-sm animate-in fade-in duration-200">
      <div role="dialog" aria-modal="true" aria-label={title} className="card relative max-h-[90dvh] w-full max-w-lg overflow-y-auto p-6 shadow-pop">
        <button
          onClick={onClose}
          disabled={isSubmitting}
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
            <h3 className="text-lg font-bold">{title}</h3>
            <p className="text-xs text-ui-textMuted">Chia sẻ kinh nghiệm luyện tập, động tác hay thành tích</p>
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-ui-red text-xs">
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
            disabled={isSubmitting}
          />

          <div className="mt-3 flex flex-wrap gap-2">
            <label className="btn-secondary cursor-pointer focus-within:ring-2 focus-within:ring-ui-accent">
              <ImagePlus className="h-4 w-4" /> Thêm ảnh
              <input aria-label="Thêm ảnh" type="file" multiple accept={IMAGE_ACCEPT} disabled={isSubmitting} className="sr-only"
                onChange={event => {
                  const selected = Array.from(event.currentTarget.files ?? []);
                  event.currentTarget.value = "";
                  if (selected.length === 0) return;
                  if (images.length + selected.length > MAX_IMAGES) {
                    setError(`Mỗi bài viết được đăng tối đa ${MAX_IMAGES} ảnh.`);
                    return;
                  }
                  if (selected.some(file => file.size > IMAGE_LIMIT_MB * 1024 * 1024)) {
                    setError(`Mỗi ảnh tối đa ${IMAGE_LIMIT_MB} MB.`);
                    return;
                  }
                  setImages([...images, ...selected]);
                  setError(null);
                }} />
            </label>
            <label className="btn-secondary cursor-pointer focus-within:ring-2 focus-within:ring-ui-accent">
              <Video className="h-4 w-4" /> {video ? "Đổi video" : "Thêm video"}
              <input aria-label="Thêm video" type="file" accept={VIDEO_ACCEPT} disabled={isSubmitting} className="sr-only"
                onChange={event => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (!file) return;
                  if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
                    setError(`Video tối đa ${MAX_VIDEO_MB} MB.`);
                    return;
                  }
                  setVideo(file);
                  setError(null);
                }} />
            </label>
          </div>
          <p className="mt-2 text-xs text-ui-textMuted">Tối đa {MAX_IMAGES} ảnh và 1 video.</p>
          {images.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              {images.map((image, index) => (
                <AttachmentPreview key={`${image.name}-${image.lastModified}-${index}`} file={image} disabled={isSubmitting}
                  onRemove={() => { setImages(images.filter((_, i) => i !== index)); setError(null); }} />
              ))}
            </div>
          )}
          {video && <div className="mt-3"><AttachmentPreview file={video} isVideo disabled={isSubmitting}
            onRemove={() => { setVideo(undefined); setError(null); }} /></div>}

          {submissionId && (
            <div className="mt-3 p-2.5 rounded-xl bg-ui-accentSoft border border-ui-accentBorder text-xs text-ui-accent flex items-center justify-between">
              <span>Đính kèm kết quả bài nộp #{submissionId}</span>
              <button
                type="button"
                disabled={isSubmitting}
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
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-ui-textMuted hover:text-ui-text transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !canPost}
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
