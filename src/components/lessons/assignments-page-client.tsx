"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AssignLessonForm } from "@/components/lessons/assign-lesson-form";

interface AssignmentsPageClientProps {
  lessons: Array<{ id: string; title: string }>;
  students: Array<{ id: string; name: string }>;
  defaultLessonId?: string;
}

export function AssignmentsPageClient({
  lessons,
  students,
  defaultLessonId,
}: AssignmentsPageClientProps) {
  // If a defaultLessonId was passed (from ?lesson= param), start with form open
  const [showForm, setShowForm] = useState(!!defaultLessonId);

  return (
    <div>
      {/* Page header row */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-foreground">Assignments</h1>
        <Button
          variant="default"
          onClick={() => setShowForm((prev) => !prev)}
        >
          Assign lesson
        </Button>
      </div>

      {/* Inline form (shown/hidden) */}
      {showForm && (
        <div className="mt-4">
          <AssignLessonForm
            lessons={lessons}
            students={students}
            defaultLessonId={defaultLessonId}
            onCollapse={() => setShowForm(false)}
          />
        </div>
      )}
    </div>
  );
}
