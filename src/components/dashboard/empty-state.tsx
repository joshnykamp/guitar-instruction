import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  heading: string;
  body: string;
}

export function EmptyState({ icon: Icon, heading, body }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-border py-12 text-center">
      <Icon className="h-8 w-8 text-muted-foreground" />
      <p className="mt-4 text-sm text-muted-foreground">{heading}</p>
      <p className="mt-2 max-w-[280px] text-base text-muted-foreground">{body}</p>
    </div>
  );
}
