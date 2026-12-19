"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { isAxiosError } from "axios";
import { ErrorBox, LoadingCard } from "../common/ui";
import { CreateExerciseModal } from "../exercise/CreateExerciseModal";
import { ExerciseCard, ExerciseDeleteToggle } from "../exercise/ExerciseCard";
import { VideoUploadModal } from "../exercise/VideoUploadModal";
import { CreatePostModal } from "../feed/CreatePostModal";
import { PostCard } from "../feed/PostCard";
import { useAuth } from "../../hooks/useAuth";
import { courseService, exerciseService } from "../../services/apiClient";
import { Course } from "../../types/course";
import { Exercise } from "../../types/exercise";
import { Post } from "../../types/post";

function errorText(error: unknown) {
  const data = isAxiosError(error) ? error.response?.data : undefined;
  return typeof data?.detail === "string" ? data.detail :
    data?.detail?.message || data?.message || "Không tải được nội dung của lớp.";
}

export function CourseContent({ courseId, showExercises }: { courseId: number; showExercises: boolean }) {
  const { isLoading, isAuthenticated, openAuth, session } = useAuth();

  if (!Number.isSafeInteger(courseId) || courseId < 1) {
    return <div className="mx-auto max-w-3xl p-6"><ErrorBox message="Không tìm thấy lớp học." /></div>;
  }
  if (isLoading) return <div className="mx-auto max-w-3xl p-6"><LoadingCard /></div>;
  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <div className="card space-y-3 p-5">
          <p>Đăng nhập để vào lớp học.</p>
          <button className="btn-primary" onClick={() => openAuth()}>Đăng nhập</button>
        </div>
      </div>
    );
  }

  return <CourseWorkspace key={courseId + ":" + session?.user_id} courseId={courseId}
    showExercises={showExercises} userId={session?.user_id} />;
}

function CourseWorkspace({ courseId, showExercises, userId }: {
  courseId: number;
  showExercises: boolean;
  userId?: number;
}) {
  const [course, setCourse] = useState<Course>();
  const [posts, setPosts] = useState<Post[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [composer, setComposer] = useState(false);
  const [createExercise, setCreateExercise] = useState(false);
  const [upload, setUpload] = useState<Exercise>();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    async function load() {
      try {
        const detail = await courseService.getCourseById(courseId);
        if (!active) return;
        setCourse(detail);
        if (!detail.can_access) return;
        if (showExercises) {
          const items = await exerciseService.getExercises(undefined, courseId);
          if (active) setExercises(items);
        } else {
          const items = await courseService.getFeed(courseId);
          if (active) setPosts(items);
        }
      } catch (failure) {
        if (active) setError(errorText(failure));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [courseId, showExercises, revision]);

  const base = `/courses/${courseId}`;
  const isTeacher = course?.teacher_id === userId;
  return (
    <div className="mx-auto min-h-[60vh] max-w-6xl space-y-5 px-4 py-8 sm:px-6">
      <Link href="/courses" className="text-sm font-semibold text-ui-accent">← Quay lại danh sách lớp</Link>
      {course && <h1 className="break-words text-3xl font-bold tracking-tight">{course.title}</h1>}
      {(error || (course && !course.can_access)) ? (
        <ErrorBox message={error || "Bảng tin và bài tập chỉ mở cho thành viên được giáo viên duyệt."} />
      ) : loading ? (
        <LoadingCard />
      ) : (
        <>
          <nav aria-label="Nội dung lớp" className="flex flex-wrap gap-2 border-b border-ui-divider pb-3">
            <Link href={base} aria-current={!showExercises ? "page" : undefined}
              className={!showExercises ? "btn-primary" : "btn-secondary"}>Bảng tin riêng</Link>
            <Link href={base + "?tab=exercises"} aria-current={showExercises ? "page" : undefined}
              className={showExercises ? "btn-primary" : "btn-secondary"}>{isTeacher ? "Quản lý bài tập" : "Bài tập lớp"}</Link>
          </nav>
          {showExercises ? (
            <section className="space-y-4">
              {isTeacher && <button className="btn-primary" onClick={() => setCreateExercise(true)}>Đăng bài mẫu cho lớp</button>}
              {isTeacher && <div><ExerciseDeleteToggle /></div>}
              {exercises.length === 0 ? <p className="card p-5 text-ui-textMuted">Lớp chưa có bài tập.</p> : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {exercises.map(exercise => <ExerciseCard key={exercise.id} exercise={exercise} onOpenUpload={setUpload}
                    onDeleted={id => setExercises(items => items.filter(item => item.id !== id))} />)}
                </div>
              )}
            </section>
          ) : (
            <section className="mx-auto max-w-3xl space-y-4">
              <button className="btn-primary" onClick={() => setComposer(true)}>Viết bài cho lớp</button>
              {posts.length === 0 && <p className="card p-5 text-ui-textMuted">Bảng tin lớp chưa có bài viết.</p>}
              {posts.map(post => <PostCard key={post.id} post={post}
                onRemoved={id => setPosts(items => items.filter(item => item.id !== id))} />)}
            </section>
          )}
          {composer && <CreatePostModal isOpen courseId={courseId} onClose={() => setComposer(false)}
            onPostCreated={post => setPosts(items => [post, ...items])} />}
          {createExercise && <CreateExerciseModal isOpen courseId={courseId} onClose={() => setCreateExercise(false)}
            onSuccess={() => setRevision(value => value + 1)} />}
          {upload && <VideoUploadModal exercise={upload} isOpen onClose={() => setUpload(undefined)} />}
        </>
      )}
    </div>
  );
}
