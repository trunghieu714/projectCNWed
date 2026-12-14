"use client";

import React from "react";
import Link from "next/link";
import { Play, UploadCloud, Shield, Sparkles, Flame, Settings } from "lucide-react";
import { Exercise } from "../../types/exercise";
import { useAuth } from "../../hooks/useAuth";

interface ExerciseCardProps {
  exercise: Exercise;
  onOpenUpload?: (exercise: Exercise) => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({ exercise, onOpenUpload }) => {
  const { isCoach } = useAuth();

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
    </div>
  );
};
