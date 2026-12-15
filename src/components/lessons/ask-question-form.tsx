"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { askQuestionAction } from "@/app/dashboard/lessons/actions";
import { askQuestionSchema } from "@/lib/validations/conversation";

export function AskQuestionForm({ assignmentId }: { assignmentId: string }) {
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = askQuestionSchema.safeParse({ assignmentId, content });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid question.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await askQuestionAction(parsed.data);
      if ("error" in result) {
        setError(result.error);
      } else {
        setContent("");
      }
    });
  }

  return (
    // The dark theme's destructive color is too dark to read as text
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 dark:[--destructive:var(--color-red-400)]"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="question">Ask your teacher a question</Label>
        <Textarea
          id="question"
          rows={4}
          placeholder="What would you like to ask about this lesson?"
          aria-invalid={!!error}
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            setError(null);
          }}
        />
      </div>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" disabled={isPending} className="self-end">
        {isPending ? (
          <>
            <Loader2 size={16} className="animate-spin mr-2" />
            Sending...
          </>
        ) : (
          "Ask question"
        )}
      </Button>
    </form>
  );
}
