"use client";

import { BookOpen, ClipboardList, LogOut, Menu, Settings, Timer, Users } from "lucide-react";
import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { signOut } from "@/lib/auth-client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { ViewAsMode } from "@/lib/view-as";
import { ThemeToggle } from "./theme-toggle";
import { ViewAsToggle } from "./view-as-toggle";

interface MobileNavProps {
  role: string;
  userName: string;
  userImage: string | null;
  showViewAsToggle: boolean;
  viewAsMode: ViewAsMode;
}

const teacherNavItems = [
  { label: "Students", icon: Users, href: "/dashboard" },
  { label: "Lessons", icon: BookOpen, href: "/dashboard/lessons" },
  { label: "Assignments", icon: ClipboardList, href: "/dashboard/assignments" },
  { label: "Practice Tools", icon: Timer, href: "/dashboard/practice" },
  { label: "Settings", icon: Settings, href: "/dashboard/settings" },
];

const studentNavItems = [
  { label: "My Lessons", icon: BookOpen, href: "/dashboard" },
  { label: "Practice Tools", icon: ClipboardList, href: "/dashboard/practice" },
  { label: "Settings", icon: Settings, href: "/dashboard/settings" },
];

export function MobileNav({
  role,
  userName,
  userImage,
  showViewAsToggle,
  viewAsMode,
}: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const navItems = role === "teacher" ? teacherNavItems : studentNavItems;
  const initial = userName.charAt(0).toUpperCase();

  const handleSignOut = async () => {
    setOpen(false);
    await signOut({ fetchOptions: { onSuccess: () => router.push("/login") } });
  };

  return (
    <header className="md:hidden fixed top-0 left-0 right-0 z-40 flex h-14 items-center justify-between border-b border-border bg-background px-4">
      {/* Hamburger */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="min-h-[44px] min-w-[44px]"
            aria-label="Open navigation menu"
          >
            <Menu className="h-6 w-6" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0 flex flex-col">
          {/* App name */}
          <div className="px-4 py-4 border-b border-border">
            <span className="text-lg font-semibold text-foreground">
              Guitar Instruction
            </span>
          </div>

          {/* Nav items */}
          <nav className="flex-1 px-2 py-2 space-y-1">
            {navItems.map((item) => {
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname === item.href ||
                    pathname.startsWith(item.href + "/");
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 px-4 py-2 min-h-[40px] rounded-md text-sm transition-colors ${
                    isActive
                      ? "border-l-[3px] border-primary bg-primary/10 text-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          {/* Bottom: user info, sign out */}
          <div className="mt-auto flex flex-col">
            {showViewAsToggle && (
              <div className="px-2 pb-2">
                <ViewAsToggle mode={viewAsMode} />
              </div>
            )}
            <Separator />
            <div className="px-4 py-3 flex items-center gap-3">
              <Avatar>
                {userImage && <AvatarImage src={userImage} alt={userName} />}
                <AvatarFallback>{initial}</AvatarFallback>
              </Avatar>
              <span className="text-sm text-foreground truncate flex-1">
                {userName}
              </span>
            </div>
            <div className="px-2 pb-3">
              <Button
                variant="ghost"
                className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                onClick={handleSignOut}
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* App name centered */}
      <span className="absolute left-1/2 -translate-x-1/2 text-base font-semibold text-foreground">
        Guitar Instruction
      </span>

      {/* Theme toggle right */}
      <ThemeToggle />
    </header>
  );
}
