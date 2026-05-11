"use client";

import { useState, useTransition } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AddStudentForm } from "@/components/lessons/add-student-form";
import { assignLessonAction } from "@/app/dashboard/assignments/actions";

interface AssignLessonFormProps {
  lessons: Array<{ id: string; title: string }>;
  students: Array<{ id: string; name: string }>;
  defaultLessonId?: string;
  onCollapse: () => void;
  onAssigned?: () => void;
}

export function AssignLessonForm({
  lessons,
  students: initialStudents,
  defaultLessonId,
  onCollapse,
  onAssigned,
}: AssignLessonFormProps) {
  const [selectedLessonId, setSelectedLessonId] = useState(defaultLessonId ?? "");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [students, setStudents] = useState(initialStudents);
  const [isPending, startTransition] = useTransition();

  const canSubmit = selectedLessonId.length > 0 && selectedStudentId.length > 0 && !isPending;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);

    startTransition(async () => {
      const result = await assignLessonAction({
        lessonId: selectedLessonId,
        studentId: selectedStudentId,
      });

      if ("error" in result) {
        setServerError(result.error);
      } else {
        // Reset selections on success
        setSelectedLessonId(defaultLessonId ?? "");
        setSelectedStudentId("");
        onAssigned?.();
        onCollapse();
      }
    });
  }

  function handleStudentAdded() {
    // The server revalidates the path, but since this is a client component
    // we hide the add student form and let the user know to refresh if needed.
    // In practice, the parent page will revalidate via revalidatePath.
    setShowAddStudent(false);
    // Optimistically add a placeholder — real data will come after page refresh
    // The page will revalidate via revalidatePath in the Server Action
  }

  return (
    <Card className="mb-6">
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Lesson select */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lesson-select">Lesson</Label>
            <Select
              value={selectedLessonId}
              onValueChange={setSelectedLessonId}
            >
              <SelectTrigger id="lesson-select" className="w-full">
                <SelectValue placeholder="Choose a lesson" />
              </SelectTrigger>
              <SelectContent>
                {lessons.map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Student select */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="student-select">Student</Label>
            {students.length > 0 ? (
              <Select
                value={selectedStudentId}
                onValueChange={setSelectedStudentId}
              >
                <SelectTrigger id="student-select" className="w-full">
                  <SelectValue placeholder="Choose a student" />
                </SelectTrigger>
                <SelectContent>
                  {students.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div className="flex flex-col gap-2">
                <p className="text-sm text-muted-foreground">
                  No students in your roster yet.
                </p>
                {!showAddStudent && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="border-dashed text-muted-foreground w-fit"
                    onClick={() => setShowAddStudent(true)}
                  >
                    Add student directly (testing)
                  </Button>
                )}
                {showAddStudent && (
                  <AddStudentForm
                    onSuccess={() => {
                      handleStudentAdded();
                      // Force a page reload to pick up newly added student
                      window.location.reload();
                    }}
                    onCancel={() => setShowAddStudent(false)}
                  />
                )}
              </div>
            )}
          </div>

          {/* Server error */}
          {serverError && (
            <p className="text-sm text-destructive" role="alert">
              {serverError}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center gap-4">
            <Button type="submit" disabled={!canSubmit}>
              {isPending ? "Assigning..." : "Assign lesson"}
            </Button>
            <button
              type="button"
              onClick={onCollapse}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Collapse form
            </button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
