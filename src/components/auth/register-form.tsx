"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";

import { registerSchema, type RegisterInput } from "@/lib/validations/auth";
import { registerAction } from "@/app/(auth)/register/actions";
import { redeemJoinCodeAction } from "@/app/dashboard/students/actions";
import { GoogleOAuthButton } from "@/components/auth/google-oauth-button";

interface RegisterFormProps {
  initialJoinCode?: string;
}

export function RegisterForm({ initialJoinCode = "" }: RegisterFormProps) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [joinCode, setJoinCode] = useState(initialJoinCode);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
  });

  const selectedRole = watch("role");

  async function onSubmit(data: RegisterInput) {
    setServerError(null);

    const formData = new FormData();
    formData.set("name", data.name);
    formData.set("email", data.email);
    formData.set("password", data.password);
    formData.set("role", data.role);

    const result = await registerAction(formData);

    if ("error" in result) {
      setServerError(result.error);
      return;
    }

    // After successful registration, attempt to redeem join code if present
    if (joinCode && joinCode.length === 6) {
      await redeemJoinCodeAction(joinCode.toUpperCase());
      // Ignore errors — user is already registered
    }

    router.push("/dashboard");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {/* Full name */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name">Full name</Label>
        <Input
          id="name"
          type="text"
          autoComplete="name"
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "name-error" : undefined}
          {...register("name")}
        />
        {errors.name && (
          <p id="name-error" className="text-xs text-destructive">
            {errors.name.message}
          </p>
        )}
      </div>

      {/* Email */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email address</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "email-error" : undefined}
          {...register("email")}
        />
        {errors.email && (
          <p id="email-error" className="text-xs text-destructive">
            {errors.email.message}
          </p>
        )}
      </div>

      {/* Password */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : "password-hint"}
            className="pr-10"
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded transition-colors"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {errors.password ? (
          <p id="password-error" className="text-xs text-destructive">
            {errors.password.message}
          </p>
        ) : (
          <p id="password-hint" className="text-xs text-muted-foreground">
            8 characters minimum
          </p>
        )}
      </div>

      {/* Role toggle */}
      <div className="flex flex-col gap-2">
        <Label>I am a...</Label>
        <RadioGroup
          value={selectedRole}
          onValueChange={(value) => setValue("role", value as "teacher" | "student", { shouldValidate: true })}
          className="grid grid-cols-2 gap-3"
          aria-invalid={!!errors.role}
          aria-describedby={errors.role ? "role-error" : undefined}
        >
          {(["teacher", "student"] as const).map((role) => (
            <label
              key={role}
              htmlFor={`role-${role}`}
              className={[
                "flex items-center gap-2 rounded-md border p-3 cursor-pointer transition-colors",
                selectedRole === role
                  ? "border-primary bg-primary/10"
                  : "border-border hover:border-primary/50",
              ].join(" ")}
            >
              <RadioGroupItem value={role} id={`role-${role}`} />
              <span className="capitalize text-sm font-medium">
                {role === "teacher" ? "Teacher" : "Student"}
              </span>
            </label>
          ))}
        </RadioGroup>
        {errors.role && (
          <p id="role-error" className="text-xs text-destructive">
            {errors.role.message}
          </p>
        )}
      </div>

      {/* Optional join code field — only visible when role === "student" */}
      {selectedRole === "student" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="joinCode">Have a join code? (optional)</Label>
          <Input
            id="joinCode"
            type="text"
            placeholder="ABC123"
            maxLength={6}
            className="font-mono uppercase"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
          />
          <p className="text-xs text-muted-foreground">
            Enter the code from your teacher&apos;s invite link.
          </p>
        </div>
      )}

      {/* Server error */}
      {serverError && (
        <p className="text-sm text-destructive" role="alert">
          {serverError}
        </p>
      )}

      {/* Submit */}
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? (
          <>
            <Loader2 size={16} className="animate-spin mr-2" />
            Creating account...
          </>
        ) : (
          "Create account"
        )}
      </Button>

      {/* OAuth divider */}
      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs text-muted-foreground">or</span>
        <Separator className="flex-1" />
      </div>

      {/* Google OAuth */}
      <GoogleOAuthButton />

      {/* Footer link */}
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
