"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { markCompleteAction } from "@/app/dashboard/actions";

interface MarkCompleteButtonProps {
  assignmentId: string;
  isCompleted: boolean;
  completedAt?: string | null;
}

function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function MarkCompleteButton({
  assignmentId,
  isCompleted,
  completedAt,
}: MarkCompleteButtonProps) {
  const [completed, setCompleted] = useState(isCompleted);
  const [completedTimestamp, setCompletedTimestamp] = useState<string | null>(
    completedAt ?? null
  );

  const mutation = useMutation({
    mutationFn: () => markCompleteAction(assignmentId),
    onSuccess: (result) => {
      if ("success" in result) {
        setCompleted(true);
        setCompletedTimestamp(result.completedAt);
      }
    },
  });

  if (completed) {
    return (
      <div className="flex flex-col items-start gap-1">
        <Badge className="bg-emerald-400/10 text-emerald-400 border-0" role="status">
          Completed
        </Badge>
        {completedTimestamp && (
          <span className="text-sm text-muted-foreground">
            Completed on {formatDate(completedTimestamp)}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending}
      >
        {mutation.isPending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Marking complete...
          </>
        ) : (
          "Mark complete"
        )}
      </Button>
      {mutation.isError && (
        <p className="text-sm text-destructive">
          Couldn&apos;t mark this lesson complete. Please try again.
        </p>
      )}
      {"error" in (mutation.data ?? {}) && (
        <p className="text-sm text-destructive">
          Couldn&apos;t mark this lesson complete. Please try again.
        </p>
      )}
    </div>
  );
}
