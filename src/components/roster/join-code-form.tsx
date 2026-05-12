"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { joinCodeSchema, type JoinCodeInput } from "@/lib/validations/roster";
import { redeemJoinCodeAction } from "@/app/dashboard/students/actions";

interface JoinCodeFormProps {
  initialCode?: string;
}

export function JoinCodeForm({ initialCode = "" }: JoinCodeFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<JoinCodeInput>({
    resolver: zodResolver(joinCodeSchema),
    defaultValues: { code: initialCode },
  });

  async function onSubmit(data: JoinCodeInput) {
    setServerError(null);
    const result = await redeemJoinCodeAction(data.code);
    if ("error" in result) {
      setServerError(result.error);
      return;
    }
    router.push("/dashboard");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="code">Join code</Label>
        <Input
          id="code"
          type="text"
          placeholder="ABC123"
          maxLength={6}
          className="font-mono uppercase"
          aria-describedby="code-helper"
          aria-invalid={!!errors.code}
          {...register("code", {
            onChange: (e) => {
              const upper = e.target.value.toUpperCase();
              setValue("code", upper, { shouldValidate: false });
            },
          })}
        />
        <p id="code-helper" className="text-sm text-muted-foreground">
          Enter the code from your teacher&apos;s invite link.
        </p>
        {errors.code && (
          <p className="text-xs text-destructive" role="alert">
            {errors.code.message}
          </p>
        )}
      </div>

      {serverError && (
        <p className="text-sm text-destructive" role="alert">
          {serverError}
        </p>
      )}

      <Button type="submit" disabled={isSubmitting} className="w-full">
        {isSubmitting ? (
          <>
            <Loader2 size={16} className="animate-spin mr-2" />
            Joining...
          </>
        ) : (
          "Join Teacher"
        )}
      </Button>
    </form>
  );
}
