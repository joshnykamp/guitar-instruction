"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { removeStudentAction } from "@/app/dashboard/students/actions";

interface RemoveStudentDialogProps {
  studentId: string;
  studentName: string;
}

export function RemoveStudentDialog({ studentId, studentName }: RemoveStudentDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRemove() {
    setError(null);
    setIsDeleting(true);
    try {
      const result = await removeStudentAction(studentId);
      if ("error" in result) {
        setError("Failed to remove student. Please try again.");
        return;
      }
      setOpen(false);
      router.refresh();
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        className="text-destructive hover:bg-destructive/10"
        aria-label={`Remove ${studentName} from roster`}
        onClick={() => setOpen(true)}
      >
        Remove
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove {studentName} from your roster?</DialogTitle>
            <DialogDescription>
              This won&apos;t delete their account.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isDeleting}
            >
              Keep Student
            </Button>
            <Button
              variant="destructive"
              onClick={handleRemove}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 size={16} className="animate-spin mr-2" />
                  Removing...
                </>
              ) : (
                "Remove Student"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
