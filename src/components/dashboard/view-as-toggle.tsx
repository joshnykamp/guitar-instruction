"use client";

import { useTransition } from "react";
import { setViewAsModeAction } from "@/app/dashboard/view-as-actions";
import { Button } from "@/components/ui/button";
import type { ViewAsMode } from "@/lib/view-as";

interface ViewAsToggleProps {
  // null in the admin area: neither mode is active and both navigate.
  mode: ViewAsMode | null;
}

const options: { mode: ViewAsMode; label: string }[] = [
  { mode: "teacher", label: "Teacher" },
  { mode: "student", label: "Student" },
];

export function ViewAsToggle({ mode }: ViewAsToggleProps) {
  const [isPending, startTransition] = useTransition();

  const handleSelect = (next: ViewAsMode) => {
    startTransition(async () => {
      const result = await setViewAsModeAction(next);
      if ("success" in result) {
        window.location.assign("/dashboard");
      }
    });
  };

  return (
    <fieldset className="flex gap-1 rounded-md bg-muted p-1" aria-label="View as">
      {options.map((option) => {
        const isActive = option.mode === mode;
        return (
          <Button
            key={option.mode}
            variant={isActive ? "default" : "ghost"}
            size="sm"
            className="flex-1 min-h-[44px]"
            aria-pressed={isActive}
            disabled={isPending}
            onClick={() => !isActive && handleSelect(option.mode)}
          >
            {option.label}
          </Button>
        );
      })}
    </fieldset>
  );
}
