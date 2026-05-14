"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { redeemJoinCodeAction } from "@/app/dashboard/students/actions";

export function JoinCodeForm({ initialCode = "" }: { initialCode?: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = code.trim();
    if (trimmed.length !== 6) {
      setError("Join code must be 6 characters.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await redeemJoinCodeAction(trimmed);
      if ("error" in result) {
        setError(result.error);
      } else {
        router.push("/dashboard");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="code">Join code</Label>
        <Input
          id="code"
          type="text"
          placeholder="ABC123"
          maxLength={6}
          className="font-mono uppercase"
          aria-describedby="code-helper"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
        <p id="code-helper" className="text-sm text-muted-foreground">
          Enter the code from your teacher&apos;s invite link.
        </p>
      </div>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" disabled={isPending} className="w-full">
        {isPending ? (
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
