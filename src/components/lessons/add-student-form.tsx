"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addStudentByEmailAction } from "@/app/dashboard/assignments/actions";

interface AddStudentFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export function AddStudentForm({ onSuccess, onCancel }: AddStudentFormProps) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await addStudentByEmailAction(email);
      if ("error" in result) {
        setError(result.error);
      } else {
        setEmail("");
        onSuccess();
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="student@example.com"
          aria-label="Student email address"
          disabled={isPending}
          className="flex-1"
        />
        <Button type="submit" variant="default" size="sm" disabled={isPending || !email.trim()}>
          {isPending ? "Adding..." : "Add"}
        </Button>
        <button
          type="button"
          onClick={onCancel}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          disabled={isPending}
        >
          Cancel
        </button>
      </div>
      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
    </form>
  );
}
