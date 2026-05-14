---
phase: 04-progress-tracking
reviewed: 2026-05-14T00:00:00Z
depth: standard
files_reviewed: 2
files_reviewed_list:
  - src/__tests__/lessons/assigned-lessons-section.test.ts
  - src/app/dashboard/students/[studentId]/page.tsx
findings:
  critical: 2
  warning: 4
  info: 1
  total: 7
status: issues_found
---

# Phase 04: Code Review Report

**Reviewed:** 2026-05-14
**Depth:** standard
**Files Reviewed:** 2
**Status:** issues_found

## Summary

Two files were reviewed: the student detail page server component and its associated test suite. The page implements IDOR protection correctly, uses proper authorization checks, and the assigned-lessons query is well-structured. However, two blockers were found: `ScoreHistoryTable` receives no `studentId` prop (rendering it unscoped and permanently broken for future Phase 5 data), and that same component unconditionally renders both an empty state and an empty table skeleton, producing a double-render UI bug today. Four warnings cover flaky test behavior, unnecessary repeated disk I/O in tests, brittle source-text test assertions, and missing `scope` attributes on table headers.

---

## Critical Issues

### CR-01: `ScoreHistoryTable` has no `studentId` prop — permanently unscoped

**File:** `src/app/dashboard/students/[studentId]/page.tsx:171`

**Issue:** `<ScoreHistoryTable />` is called with no props. The component signature accepts nothing. When Phase 5 populates the chord timer score rows, it will either query all users' scores (data leak across students) or require a breaking refactor. The call site already knows the student (`studentId` is in scope on line 29) — it simply never passes it. This is not a "stub that will be filled in" — it is an interface design flaw that guarantees Phase 5 must touch this call site.

**Fix:**
```tsx
// score-history-table.tsx — add prop
interface ScoreHistoryTableProps {
  studentId: string;
}
export function ScoreHistoryTable({ studentId }: ScoreHistoryTableProps) { ... }

// page.tsx — line 171
<ScoreHistoryTable studentId={studentId} />
```

---

### CR-02: `ScoreHistoryTable` unconditionally renders both empty state and empty table skeleton

**File:** `src/components/roster/score-history-table.tsx:6-35`

**Issue:** The component renders the `EmptyState` block (lines 8–12) and the bordered table skeleton (lines 13–34) unconditionally — they both always appear. A teacher viewing the student detail page today sees "No scores yet" immediately followed by an empty bordered table with column headers and no rows. This is not a stub placeholder pattern; it is two conflicting UI states rendered simultaneously. The empty table also renders even when scores exist (once Phase 5 populates data), because the conditional logic to hide it is missing.

**Fix:**
```tsx
export function ScoreHistoryTable({ studentId }: ScoreHistoryTableProps) {
  // Phase 5: query scores for studentId here
  const scores: ScoreRow[] = []; // replace with real query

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
    <div className="overflow-hidden rounded-lg border border-border">
      <table className="w-full text-sm">
        {/* ... thead + rows ... */}
      </table>
    </div>
  );
}
```

---

## Warnings

### WR-01: Test 8 (`formatDate`) is timezone-sensitive and may be flaky in CI

**File:** `src/__tests__/lessons/assigned-lessons-section.test.ts:77-80`

**Issue:** `new Date("2025-11-03T12:00:00Z")` creates a UTC timestamp. `toLocaleDateString` renders in the test runner's local timezone. In environments running at UTC+13 or later, this UTC date resolves to "Nov 4, 2025" — the regex `/Nov\s+\d,\s+2025/` would still match a single-digit day 4, so this specific case survives. However, near month boundaries (e.g., "2025-10-31T23:00:00Z") the same pattern would fail by yielding "Nov 1" instead of "Oct 31". The test is establishing a pattern that is one input change away from a timezone-flaky failure.

**Fix:**
```ts
// Pin timezone explicitly or use UTC methods
it("formatDate produces human-readable date strings", () => {
  // Use a date safely mid-month to avoid boundary issues
  const date = new Date("2025-11-15T12:00:00Z");
  const result = formatDate(date);
  expect(result).toMatch(/Nov\s+1[45],\s+2025/);
});
// OR set TZ=UTC in vitest config / CI environment
```

---

### WR-02: `getPageSource()` reads from disk on every test invocation (9 calls)

**File:** `src/__tests__/lessons/assigned-lessons-section.test.ts:23-25`

**Issue:** `getPageSource()` calls `readFileSync` each time it is invoked. It is called 9 times across 9 separate test cases. The file is resolved once (line 19-22) but the read is not cached. This is unnecessary repeated I/O in a synchronous test suite.

**Fix:**
```ts
// Read once at module scope or in a beforeAll
const PAGE_SOURCE = readFileSync(PAGE_PATH, "utf-8");

describe("...", () => {
  it("...", () => {
    expect(PAGE_SOURCE).toContain("Assigned Lessons");
  });
});
```

---

### WR-03: Tests validate source text, not runtime behavior — brittle against safe refactors

**File:** `src/__tests__/lessons/assigned-lessons-section.test.ts:29-94`

**Issue:** Nine of ten tests assert on raw source file text (e.g., `expect(src).toContain('variant="secondary"')`). These tests will fail if an auto-formatter changes double quotes to single quotes, if a component is renamed with the same semantics, or if the Tailwind class is extracted to a `cn()` variable. They would also pass if the searched string appears in a comment. Source-text testing gives false confidence: the string can be present but unreachable (dead code) and the test still passes.

**Fix:** Where possible, prefer rendering-based assertions using React Testing Library or integration tests. For server components, at minimum document that these are structural lint tests and gate them from blocking CI on formatting-only changes. For the import and query structure tests (Tests 2, 6, 7, 10), source-text checks are more acceptable as they cover schema coupling that is hard to test otherwise.

---

### WR-04: Table headers in `ScoreHistoryTable` missing `scope="col"` attribute

**File:** `src/components/roster/score-history-table.tsx:17-25`

**Issue:** The `<th>` elements in `ScoreHistoryTable` lack `scope="col"`. The student detail page's assigned-lessons table (page.tsx lines 126-134) correctly uses `scope="col"` on all `<th>` elements, but `ScoreHistoryTable` does not. This inconsistency means the score history table is less accessible (screen readers may not correctly associate header cells with data columns).

**Fix:**
```tsx
<th scope="col" className="px-4 py-3 text-left font-medium text-muted-foreground">
  Chord Combination
</th>
```

---

## Info

### IN-01: `formatDate` is duplicated between the test file and the page component

**File:** `src/__tests__/lessons/assigned-lessons-section.test.ts:10-16`

**Issue:** `formatDate` is defined identically in both `page.tsx` (lines 16-22) and the test file (lines 10-16). If the formatting logic changes in the page, the test's copy diverges silently. The test validates the helper's behavior but maintains its own copy rather than importing from the source under test.

**Fix:** Export `formatDate` from `page.tsx` (or move it to a shared utility) and import it in the test. Alternatively, since `formatDate` is a pure function tested in isolation, colocating it in a utility module would make it importable from both.

---

_Reviewed: 2026-05-14_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
