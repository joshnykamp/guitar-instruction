import { Timer } from "lucide-react";

import { EmptyState } from "@/components/dashboard/empty-state";

export function ScoreHistoryTable() {
  return (
    <div>
      <EmptyState
        icon={Timer}
        heading="No scores yet"
        body="The student hasn't used the Chord Timer yet."
      />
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
            {/* Phase 5 populates rows from chordTimerScore query */}
          </tbody>
        </table>
      </div>
    </div>
  );
}
