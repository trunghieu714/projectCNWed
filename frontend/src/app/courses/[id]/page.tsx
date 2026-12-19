import { Suspense } from "react";
import { Spinner } from "../../../components/common/ui";
import { CourseContent } from "../../../components/course/CourseContent";

export default function CoursePage({ params, searchParams }: {
  params: { id: string };
  searchParams: { tab?: string };
}) {
  return (
    <Suspense fallback={<Spinner />}>
      <CourseContent courseId={Number(params.id)} showExercises={searchParams.tab === "exercises"} />
    </Suspense>
  );
}
