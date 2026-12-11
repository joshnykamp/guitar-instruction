import type { ReactNode } from "react";

export interface ThreadMessage {
  id: string;
  authorName: string;
  content: string;
  createdAt: Date;
}

function formatDateTime(date: Date): string {
  return date.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// Read-only list of a thread's messages, oldest first
export function QuestionThread({
  messages,
  emptyState,
}: {
  messages: ThreadMessage[];
  emptyState: ReactNode;
}) {
  if (messages.length === 0) {
    return <>{emptyState}</>;
  }

  const ordered = [...messages].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
  );

  return (
    <ul className="flex flex-col gap-3">
      {ordered.map((m) => (
        <li key={m.id} className="rounded-md border border-border p-3">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-sm font-medium text-foreground">
              {m.authorName}
            </span>
            <time
              dateTime={m.createdAt.toISOString()}
              className="text-xs text-muted-foreground"
            >
              {formatDateTime(m.createdAt)}
            </time>
          </div>
          <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
            {m.content}
          </p>
        </li>
      ))}
    </ul>
  );
}
