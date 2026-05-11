import Link from "next/link";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MarkCompleteButton } from "@/components/lessons/mark-complete-button";

interface StudentLessonCardProps {
  lessonId: string;
  lessonTitle: string;
  teacherName: string;
  assignedAt: string;
  assignmentId: string;
  isCompleted: boolean;
  completedAt?: string | null;
  sectionTypes: string[];
}

const SECTION_TYPE_LABELS: Record<string, string> = {
  notes: "Notes",
  youtube: "Video",
  tab: "Tab",
  goals: "Goals",
};

function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function StudentLessonCard({
  lessonId,
  lessonTitle,
  teacherName,
  assignedAt,
  assignmentId,
  isCompleted,
  completedAt,
  sectionTypes,
}: StudentLessonCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">
          <Link
            href={`/dashboard/lessons/${lessonId}`}
            className="hover:underline"
          >
            {lessonTitle}
          </Link>
        </CardTitle>
        <p className="text-sm text-muted-foreground">From {teacherName}</p>
        <p className="text-sm text-muted-foreground">
          Assigned {formatDate(assignedAt)}
        </p>
      </CardHeader>
      {sectionTypes.length > 0 && (
        <CardContent className="pb-2">
          <div className="flex flex-wrap gap-1">
            {sectionTypes.map((type) => (
              <Badge key={type} variant="secondary">
                {SECTION_TYPE_LABELS[type] ?? type}
              </Badge>
            ))}
          </div>
        </CardContent>
      )}
      <CardFooter>
        <MarkCompleteButton
          assignmentId={assignmentId}
          isCompleted={isCompleted}
          completedAt={completedAt}
        />
      </CardFooter>
    </Card>
  );
}
