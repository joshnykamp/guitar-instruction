"use client";

import { useState, useTransition } from "react";
import { GraduationCap, BookOpen, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setRoleAction } from "@/app/(auth)/auth/role-select/actions";

type Role = "teacher" | "student";

export function RoleSelectForm() {
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit() {
    if (!selectedRole) return;

    setServerError(null);

    startTransition(async () => {
      const result = await setRoleAction(selectedRole);
      // setRoleAction redirects on success, so we only reach here on error
      if (result && "error" in result) {
        setServerError(result.error);
      }
    });
  }

  const roles: Array<{
    value: Role;
    icon: React.ElementType;
    label: string;
    subtext: string;
  }> = [
    {
      value: "teacher",
      icon: GraduationCap,
      label: "I'm a teacher",
      subtext: "Manage students and create lessons",
    },
    {
      value: "student",
      icon: BookOpen,
      label: "I'm a student",
      subtext: "View lessons and practice tools",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Role selection cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {roles.map(({ value, icon: Icon, label, subtext }) => (
          <button
            key={value}
            type="button"
            onClick={() => setSelectedRole(value)}
            className={[
              "flex flex-col items-center gap-3 rounded-lg border-2 p-4 text-center transition-colors cursor-pointer",
              selectedRole === value
                ? "border-primary bg-primary/10"
                : "border-border hover:border-primary/50",
            ].join(" ")}
            aria-pressed={selectedRole === value}
          >
            <Icon size={32} className="text-foreground" />
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium leading-tight">{label}</span>
              <span className="text-xs text-muted-foreground leading-snug">{subtext}</span>
            </div>
          </button>
        ))}
      </div>

      {/* Server error */}
      {serverError && (
        <p role="alert" className="text-sm text-destructive text-center">
          {serverError}
        </p>
      )}

      {/* Confirm button */}
      <Button
        type="button"
        className="w-full"
        disabled={selectedRole === null || isPending}
        onClick={handleSubmit}
      >
        {isPending ? (
          <>
            <Loader2 size={16} className="animate-spin mr-2" />
            Confirming...
          </>
        ) : (
          "Confirm role"
        )}
      </Button>
    </div>
  );
}
