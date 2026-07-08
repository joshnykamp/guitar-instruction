"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  setRoleAction,
  banUserAction,
  unbanUserAction,
  removeUserAction,
  updateEmailAction,
  requestPasswordResetAction,
} from "@/app/admin/actions";

interface EditUserDialogProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: string | null;
    banned: boolean | null;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditUserDialog({ user, open, onOpenChange }: EditUserDialogProps) {
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState(user.role ?? "student");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isBanning, setIsBanning] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [suspendDialogOpen, setSuspendDialogOpen] = useState(false);

  async function handleSave() {
    setError(null);
    setIsSubmitting(true);
    try {
      const emailChanged = email !== user.email;
      const roleChanged = role !== user.role;

      if (!emailChanged && !roleChanged) {
        onOpenChange(false);
        return;
      }

      if (emailChanged) {
        const result = await updateEmailAction(user.id, email);
        if ("error" in result) {
          setError(result.error);
          return;
        }
      }

      if (roleChanged) {
        const result = await setRoleAction(user.id, role);
        if ("error" in result) {
          setError(result.error);
          return;
        }
      }

      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handlePasswordReset() {
    setError(null);
    setResetSuccess(false);
    setIsResetting(true);
    try {
      const result = await requestPasswordResetAction(email);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setResetSuccess(true);
    } finally {
      setIsResetting(false);
    }
  }

  async function handleSuspend() {
    setError(null);
    setIsBanning(true);
    try {
      const result = await banUserAction(user.id);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setSuspendDialogOpen(false);
      onOpenChange(false);
    } finally {
      setIsBanning(false);
    }
  }

  async function handleUnsuspend() {
    setError(null);
    setIsBanning(true);
    try {
      const result = await unbanUserAction(user.id);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      onOpenChange(false);
    } finally {
      setIsBanning(false);
    }
  }

  async function handleDelete() {
    setError(null);
    setIsDeleting(true);
    try {
      const result = await removeUserAction(user.id);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      onOpenChange(false);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit {user.name}</DialogTitle>
          <DialogDescription>
            Manage account settings, role, and access for this user.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {/* Section 1: Email */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="edit-email">Email address</Label>
            <Input
              id="edit-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          {/* Section 2: Role */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="edit-role">Role</Label>
            <Select value={role} onValueChange={setRole} disabled={isSubmitting}>
              <SelectTrigger id="edit-role">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="teacher">Teacher</SelectItem>
                <SelectItem value="student">Student</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator />

          {/* Section 3: Password reset */}
          <div className="flex flex-col gap-2">
            <Button
              variant="outline"
              onClick={handlePasswordReset}
              disabled={isResetting}
              className="w-fit"
            >
              {isResetting ? (
                <>
                  <Loader2 size={16} className="animate-spin mr-2" />
                  Sending...
                </>
              ) : (
                "Send password reset"
              )}
            </Button>
            {resetSuccess && (
              <p className="text-sm text-muted-foreground">
                Password reset email sent.
              </p>
            )}
          </div>

          {/* Section 4: Suspend / Unsuspend */}
          <div className="flex flex-col gap-2">
            {user.banned ? (
              <Button
                variant="outline"
                onClick={handleUnsuspend}
                disabled={isBanning}
                className="w-fit"
              >
                {isBanning ? (
                  <>
                    <Loader2 size={16} className="animate-spin mr-2" />
                    Unsuspending...
                  </>
                ) : (
                  "Unsuspend account"
                )}
              </Button>
            ) : (
              <>
                <Button
                  variant="outline"
                  onClick={() => setSuspendDialogOpen(true)}
                  disabled={isBanning}
                  className="w-fit text-destructive hover:bg-destructive/10"
                >
                  Suspend account
                </Button>

                {/* Nested suspend confirmation dialog (Dialog, not AlertDialog — reversible action) */}
                <Dialog open={suspendDialogOpen} onOpenChange={setSuspendDialogOpen}>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Suspend {user.name}?</DialogTitle>
                      <DialogDescription>
                        This will block new logins. Existing sessions remain active until they expire.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <Button
                        variant="outline"
                        onClick={() => setSuspendDialogOpen(false)}
                        disabled={isBanning}
                      >
                        Keep Account
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={handleSuspend}
                        disabled={isBanning}
                      >
                        {isBanning ? (
                          <>
                            <Loader2 size={16} className="animate-spin mr-2" />
                            Suspending...
                          </>
                        ) : (
                          "Suspend Account"
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </>
            )}
          </div>

          {/* Section 5: Delete account */}
          <div className="flex flex-col gap-2">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  className="w-fit text-destructive hover:bg-destructive/10"
                >
                  Delete account
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete {user.name}&apos;s account?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently deletes the account and all associated data (lessons,
                    assignments, scores). This cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep Account</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {isDeleting ? (
                      <>
                        <Loader2 size={16} className="animate-spin mr-2" />
                        Deleting...
                      </>
                    ) : (
                      "Delete Account"
                    )}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>

          {/* Error display */}
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Discard Changes
          </Button>
          <Button
            variant="default"
            onClick={handleSave}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin mr-2" />
                Saving...
              </>
            ) : (
              "Save changes"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
