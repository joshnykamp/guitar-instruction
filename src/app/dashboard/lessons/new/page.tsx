import { LessonBuilder } from "@/components/lessons/lesson-builder";

export default function NewLessonPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-xl font-semibold text-foreground mb-6">
        New lesson
      </h1>
      <LessonBuilder />
    </div>
  );
}
