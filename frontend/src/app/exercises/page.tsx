"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Dumbbell, Search, Filter, Plus, Shield, Flame, Sparkles, Award } from "lucide-react";
import { Exercise } from "../../types/exercise";
import { exerciseService } from "../../services/apiClient";
import { ExerciseCard, ExerciseDeleteToggle } from "../../components/exercise/ExerciseCard";
import { VideoUploadModal } from "../../components/exercise/VideoUploadModal";
import { CreateExerciseModal } from "../../components/exercise/CreateExerciseModal";
import { useAuth } from "../../hooks/useAuth";

export default function ExercisesPage() {
  const { isCoach, isAuthenticated, isLoading: isCheckingSession, openAuth, session } = useAuth();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const categories = [
    { id: "all", label: "Tất cả", icon: Dumbbell },
    { id: "military", label: "Điều lệnh Quân sự", icon: Shield },
    { id: "sword_dance", label: "Múa kiếm", icon: Flame },
    { id: "artistic_dance", label: "Vũ đạo nghệ thuật", icon: Sparkles },
  ];

  const fetchExercises = () => {
    setIsLoading(true);
    exerciseService
      .getExercises(selectedCategory === "all" ? undefined : selectedCategory)
      .then((data) => {
        setExercises(data);
        setIsLoading(false);
      })
      .catch(() => {
        setExercises([]);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    if (!isCheckingSession) fetchExercises();
  }, [selectedCategory, isCheckingSession, session?.user_id]);

  const filteredExercises = exercises.filter((ex) =>
    ex.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (ex.description && ex.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header Phân Biệt Quyền Rõ Ràng */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-ui-divider">
        <div>
          <h1 className="text-3xl font-black text-ui-text">
            {isCoach ? "Quản Lý Kho Bài Tập Mẫu" : "Kho Bài Tập Vận Động"}
          </h1>
          <p className="text-sm text-ui-textMuted mt-1 max-w-2xl leading-relaxed">
            {isCoach
              ? "Bạn có thể tải lên các bài tập mẫu mới kèm video chuẩn để trích xuất Pose 3D và làm căn cứ đối sánh cho học viên."
              : "Chọn bài tập mẫu chuẩn của Huấn luyện viên, xem kỹ hướng dẫn và nộp video thực hiện để nhận đánh giá chi tiết."}
          </p>
        </div>

        {/* Nút Tạo Bài Tập Dành Riêng Cho Huấn Luyện Viên */}
        {isCoach && (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="btn-primary shrink-0 px-5"
          >
            <Plus className="w-4 h-4" />
            + Đăng Bài Tập Mới (HLV)
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      {isCoach && <ExerciseDeleteToggle />}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-2 bg-ui-card p-1.5 rounded-2xl border border-ui-divider w-full md:w-auto">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
                  isSelected
                    ? "bg-ui-accent text-white"
                    : "text-ui-textMuted hover:text-ui-text hover:bg-ui-hover"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-ui-textMuted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm bài tập..."
            className="w-full bg-ui-card border border-ui-divider rounded-xl pl-10 pr-4 py-2.5 text-xs text-ui-text placeholder:text-ui-textMuted focus:outline-none focus:border-ui-accentHover transition"
          />
        </div>
      </div>

      {/* Exercises Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-ui-card rounded-2xl border border-ui-divider p-6 h-60 animate-pulse" />
          ))}
        </div>
      ) : !isAuthenticated || filteredExercises.length === 0 ? (
        <div className="bg-ui-card rounded-2xl border border-ui-divider p-12 text-center text-ui-textMuted">
          <Dumbbell className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="mb-3 text-sm font-semibold text-ui-textSecondary">
            {searchQuery ? "Không tìm thấy bài tập phù hợp." : "Bài tập hiện ra khi bạn tham gia lớp hoặc phụ trách lớp."}
          </p>
          <Link href="/courses" className="btn-secondary">Xem danh sách lớp</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredExercises.map((ex) => (
            <ExerciseCard
              key={ex.id}
              exercise={ex}
              onDeleted={(id) => setExercises((items) => items.filter((item) => item.id !== id))}
              onOpenUpload={(item) => {
                if (!isAuthenticated) return openAuth("Đăng nhập để nộp bài tập.");
                setSelectedExercise(item);
                setIsUploadModalOpen(true);
              }}
            />
          ))}
        </div>
      )}

      {/* Modal Nộp Bài Tập Dành Cho Học Viên */}
      {selectedExercise && (
        <VideoUploadModal
          exercise={selectedExercise}
          isOpen={isUploadModalOpen}
          onClose={() => setIsUploadModalOpen(false)}
        />
      )}

      {/* Modal Đăng Bài Mẫu Mới Dành Cho Huấn Luyện Viên */}
      {isCoach && (
        <CreateExerciseModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={() => {
            setIsCreateModalOpen(false);
            fetchExercises();
          }}
        />
      )}
    </div>
  );
}
