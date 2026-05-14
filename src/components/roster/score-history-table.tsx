import { Timer } from "lucide-react";

import { EmptyState } from "@/components/dashboard/empty-state";
import { formatChordPair } from "@/lib/chords";

interface ScoreHistoryTableProps {
  scores: { id: string; chordPair: string; count: number; recordedAt: Date }[];
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function ScoreHistoryTable({ scores }: ScoreHistoryTableProps) {
  if (scores.length === 0) {
    return (
      <EmptyState
        icon={Timer}
        heading="No scores yet"
        body="The student hasn't used the Chord Timer yet."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border mt-4">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/50">
            <th className="px-4 py-3 text-left font-medium text-muted-foreground">
              Chord Combination
            </th>
            <th className="px-4 py-3 text-left font-medium text-muted-foreground">
              Count
            </th>
            <th className="px-4 py-3 text-left font-medium text-muted-foreground">
              Date
            </th>
          </tr>
        </thead>
        <tbody>
          {scores.map((score) => (
            <tr key={score.id} className="border-b border-border last:border-0">
              <td className="px-4 py-3 text-foreground">
                {formatChordPair(score.chordPair)}
              </td>
              <td className="px-4 py-3 text-foreground">{score.count}</td>
              <td className="px-4 py-3 text-muted-foreground">
                {formatDate(score.recordedAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
