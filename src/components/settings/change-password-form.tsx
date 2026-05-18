"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(8, "Password must be at least 8 characters"),
    newPassword: z.string().min(8, "Password must be at least 8 characters"),
    confirmNewPassword: z
      .string()
      .min(8, "Password must be at least 8 characters"),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "Passwords don't match.",
    path: ["confirmNewPassword"],
  });

type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export function ChangePasswordForm() {
  const [formState, setFormState] = useState<"form" | "success">("form");
  const [serverError, setServerError] = useState<string | null>(null);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
  });

  async function onSubmit(data: ChangePasswordInput) {
    setServerError(null);
    const result = await authClient.changePassword({
      currentPassword: data.currentPassword,
      newPassword: data.newPassword,
    });

    if (result?.error) {
      setServerError(result.error.message ?? "Failed to update password.");
    } else {
      setFormState("success");
      reset();
    }
  }

  if (formState === "success") {
    return (
      <div className="flex flex-col items-center gap-4 py-4 text-center">
        <CheckCircle2 size={24} className="text-primary" />
        <div className="flex flex-col gap-1.5">
          <h3 className="text-lg font-semibold">Password updated</h3>
          <p className="text-sm text-muted-foreground">
            Your password has been changed successfully.
          </p>
        </div>
        <Button
          variant="outline"
          className="mt-2"
          onClick={() => setFormState("form")}
        >
          Change again
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {/* Current password */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="current-password">Current password</Label>
        <div className="relative">
          <Input
            id="current-password"
            type={showCurrentPassword ? "text" : "password"}
            autoComplete="current-password"
            aria-invalid={!!errors.currentPassword}
            aria-describedby={
              errors.currentPassword ? "current-password-error" : undefined
            }
            className="pr-10"
            {...register("currentPassword")}
          />
          <button
            type="button"
            onClick={() => setShowCurrentPassword((prev) => !prev)}
            aria-label={
              showCurrentPassword ? "Hide password" : "Show password"
            }
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded transition-colors"
          >
            {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {errors.currentPassword && (
          <p id="current-password-error" className="text-xs text-destructive">
            {errors.currentPassword.message}
          </p>
        )}
      </div>

      {/* New password */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="new-password">New password</Label>
        <div className="relative">
          <Input
            id="new-password"
            type={showNewPassword ? "text" : "password"}
            autoComplete="new-password"
            aria-invalid={!!errors.newPassword}
            aria-describedby={
              errors.newPassword ? "new-password-error" : "new-password-hint"
            }
            className="pr-10"
            {...register("newPassword")}
          />
          <button
            type="button"
            onClick={() => setShowNewPassword((prev) => !prev)}
            aria-label={showNewPassword ? "Hide password" : "Show password"}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded transition-colors"
          >
            {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {errors.newPassword ? (
          <p id="new-password-error" className="text-xs text-destructive">
            {errors.newPassword.message}
          </p>
        ) : (
          <p id="new-password-hint" className="text-xs text-muted-foreground">
            8 characters minimum
          </p>
        )}
      </div>

      {/* Confirm new password */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="confirm-new-password">Confirm new password</Label>
        <div className="relative">
          <Input
            id="confirm-new-password"
            type={showConfirmNewPassword ? "text" : "password"}
            autoComplete="new-password"
            aria-invalid={!!errors.confirmNewPassword}
            aria-describedby={
              errors.confirmNewPassword
                ? "confirm-new-password-error"
                : undefined
            }
            className="pr-10"
            {...register("confirmNewPassword")}
          />
          <button
            type="button"
            onClick={() => setShowConfirmNewPassword((prev) => !prev)}
            aria-label={
              showConfirmNewPassword
                ? "Hide confirm password"
                : "Show confirm password"
            }
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded transition-colors"
          >
            {showConfirmNewPassword ? (
              <EyeOff size={16} />
            ) : (
              <Eye size={16} />
            )}
          </button>
        </div>
        {errors.confirmNewPassword && (
          <p
            id="confirm-new-password-error"
            className="text-xs text-destructive"
          >
            {errors.confirmNewPassword.message}
          </p>
        )}
      </div>

      {/* Server error */}
      {serverError && (
        <p className="text-sm text-destructive">{serverError}</p>
      )}

      {/* Submit */}
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? (
          <>
            <Loader2 size={16} className="animate-spin mr-2" />
            Updating...
          </>
        ) : (
          "Update password"
        )}
      </Button>
    </form>
  );
}
