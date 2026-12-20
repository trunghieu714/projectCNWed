"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Play, UploadCloud, Shield, Sparkles, Flame, Settings, Trash2, History } from "lucide-react";
import { isAxiosError } from "axios";
import { Exercise } from "../../types/exercise";
import { useAuth } from "../../hooks/useAuth";
import { exerciseService } from "../../services/apiClient";

const deleteButtonPreference = "motionai-hide-exercise-delete";

function subscribe(listener: () => void) {
  window.addEventListener(deleteButtonPreference, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(deleteButtonPreference, listener);
    window.removeEventListener("storage", listener);
  };
}

function isDeleteHidden() {
  return localStorage.getItem(deleteButtonPreference) === "true";
}

function useDeleteHidden() {
  return useSyncExternalStore(subscribe, isDeleteHidden, () => false);
}

export function ExerciseDeleteToggle() {
  const hidden = useDeleteHidden();
  return (
    <label className="inline-flex items-center gap-2 text-sm text-ui-textSecondary">
      <input type="checkbox" checked={hidden} onChange={(event) => {
        localStorage.setItem(deleteButtonPreference, String(event.target.checked));
        window.dispatchEvent(new Event(deleteButtonPreference));
      }} />
      Ẩn nút xóa bài tập khi demo
    </label>
  );
}

interface ExerciseCardProps {
  exercise: Exercise;
  onOpenUpload?: (exercise: Exercise) => void;
  onDeleted?: (id: number) => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({ exercise, onOpenUpload, onDeleted }) => {
  const { isCoach, isAdmin, session } = useAuth();
  const hideDelete = useDeleteHidden();
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const canDelete = isAdmin || (isCoach && session?.user_id === exercise.created_by);

  async function deleteExercise() {
    if (!window.confirm(`Xóa bài mẫu “${exercise.title}” và bài đăng đi kèm?`)) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await exerciseService.deleteExercise(exercise.id);
      setDeleted(true);
      onDeleted?.(exercise.id);
    } catch (error) {
      const detail = isAxiosError(error) ? error.response?.data?.detail : undefined;
      setDeleteError(typeof detail === "string" ? detail : "Không xóa được bài tập. Vui lòng thử lại.");
    } finally {
      setDeleting(false);
    }
  }

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case "military":
        return {
          label: "Điều lệnh Quân sự",
          icon: Shield,
          color: "bg-emerald-50 text-ui-green border-emerald-200",
        };
      case "sword_dance":
        return {
          label: "Múa kiếm cổ phong",
          icon: Flame,
          color: "bg-amber-50 text-ui-orange border-amber-200",
        };
      default:
        return {
          label: "Vũ đạo nghệ thuật",
          icon: Sparkles,
          color: "bg-purple-50 text-purple-800 border-purple-200",
        };
    }
  };

  const badge = getCategoryBadge(exercise.category);
  const BadgeIcon = badge.icon;

  if (deleted) return null;
  return (
    <div className="card group flex flex-col justify-between p-5 transition hover:border-ui-accentBorder">
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.color}`}>
            <BadgeIcon className="w-3.5 h-3.5" />
            {badge.label}
          </span>
          <span className="text-[11px] text-ui-textMuted">ID: #{exercise.id}</span>
        </div>

        <h3 className="text-lg font-bold text-ui-text group-hover:text-ui-accent transition mb-2">
          {exercise.title}
        </h3>

        <p className="text-ui-textMuted text-xs line-clamp-3 leading-relaxed mb-4">
          {exercise.description || "Bài tập rèn luyện kỹ năng vận động chuẩn xác theo hướng dẫn mẫu của Huấn luyện viên."}
        </p>
      </div>

      <div className="pt-4 border-t border-ui-divider flex items-center gap-2 mt-auto">
        <Link
          href={`/exercises/${exercise.id}`}
          className="flex-1 flex items-center justify-center gap-1.5 bg-ui-hover hover:bg-ui-divider text-ui-text text-xs font-semibold py-2.5 px-3 rounded-xl transition"
        >
          <Play className="w-3.5 h-3.5" />
          Xem Mẫu
        </Link>

        {/* Phân biệt rõ quyền Huấn luyện viên vs Học viên */}
        {isCoach ? (
          <Link
            href={`/exercises/${exercise.id}`}
            className="flex-1 flex items-center justify-center gap-1.5 bg-amber-50 hover:bg-amber-800 border border-amber-200 text-ui-orange hover:text-white text-xs font-bold py-2.5 px-3 rounded-xl transition"
          >
            <Settings className="w-3.5 h-3.5" />
            Quản Lý & Bài Nộp
          </Link>
        ) : (
          <button
            onClick={() => onOpenUpload && onOpenUpload(exercise)}
            className="flex-1 flex items-center justify-center gap-1.5 bg-ui-green hover:bg-ui-greenHover text-white text-xs font-semibold py-2.5 px-3 rounded-xl transition shadow-md shadow-emerald-500/20"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            Nộp Bài
          </button>
        )}
      </div>
      {!isCoach && (
        <Link
          href={`/exercises/${exercise.id}?tab=history`}
          className="mt-2 flex items-center justify-center gap-1.5 rounded-xl border border-ui-divider px-3 py-2.5 text-xs font-semibold text-ui-textSecondary transition hover:border-ui-accentBorder hover:bg-ui-hover hover:text-ui-accent"
        >
          <History className="w-3.5 h-3.5" aria-hidden="true" />
          Lịch sử nộp bài
        </Link>
      )}
      {canDelete && !hideDelete && (
        <button type="button" onClick={deleteExercise} disabled={deleting}
          className="mt-3 inline-flex items-center gap-2 self-start rounded-lg px-2 py-2 text-sm font-semibold text-ui-red hover:bg-ui-hover disabled:opacity-60">
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          {deleting ? "Đang xóa…" : "Xóa bài mẫu"}
        </button>
      )}
      {deleteError && <p role="alert" className="mt-2 text-sm text-ui-red">{deleteError}</p>}
    </div>
  );
};
