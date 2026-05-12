"use client";

import { useState, useTransition } from "react";
import { Check, Copy, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { generateInviteAction } from "@/app/dashboard/students/actions";

interface InviteLinkBlockProps {
  code: string | null;
  expiresAt: Date | null;
  appUrl: string;
}

export function InviteLinkBlock({ code, expiresAt, appUrl }: InviteLinkBlockProps) {
  const [currentCode, setCurrentCode] = useState(code);
  const [currentExpiresAt, setCurrentExpiresAt] = useState(expiresAt);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const inviteUrl = currentCode ? `${appUrl}/join/${currentCode}` : "";

  function getDaysLabel(expiry: Date): string {
    const days = Math.ceil((expiry.getTime() - Date.now()) / 86400000);
    if (days <= 0) return "Expired";
    if (days === 1) return "Expires today";
    return `Expires in ${days} days`;
  }

  function handleGenerate() {
    setError(null);
    startTransition(async () => {
      const result = await generateInviteAction();
      if ("error" in result) {
        setError(result.error);
      } else {
        setCurrentCode(result.code);
        setCurrentExpiresAt(result.expiresAt);
      }
    });
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Failed to copy to clipboard");
    }
  }

  if (!currentCode) {
    return (
      <div className="mb-6">
        <Button onClick={handleGenerate} disabled={isPending}>
          {isPending ? "Generating..." : "Generate Invite Link"}
        </Button>
        {error && (
          <p className="mt-2 text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <Card className="mb-6">
      <CardContent className="pt-6">
        <div className="flex flex-col gap-4">
          {/* Header row */}
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-foreground">Invite students</span>
            {currentExpiresAt && (
              <Badge variant="secondary">{getDaysLabel(currentExpiresAt)}</Badge>
            )}
          </div>

          {/* Invite URL row */}
          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={inviteUrl}
              className="font-mono text-sm"
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label="Copy invite link"
              onClick={handleCopy}
              disabled={isPending}
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-400" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          </div>

          {/* Code display */}
          <p className="font-mono text-2xl font-semibold tracking-widest text-foreground">
            {currentCode}
          </p>

          {/* Regenerate */}
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={handleGenerate}
              disabled={isPending}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              {isPending ? "Regenerating..." : "Regenerate Link"}
            </Button>
          </div>

          {/* Error */}
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
