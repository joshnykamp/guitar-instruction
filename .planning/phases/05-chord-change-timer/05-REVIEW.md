---
phase: 05-chord-change-timer
reviewed: 2026-05-14T00:00:00Z
depth: standard
files_reviewed: 10
files_reviewed_list:
  - src/__tests__/chord-timer/chord-timer.test.ts
  - src/app/dashboard/practice/actions.ts
  - src/app/dashboard/practice/page.tsx
  - src/app/dashboard/students/[studentId]/page.tsx
  - src/components/chord-timer/chord-timer-client.tsx
  - src/components/dashboard/mobile-nav.tsx
  - src/components/dashboard/sidebar.tsx
  - src/components/roster/score-history-table.tsx
  - src/lib/chords.ts
  - src/lib/validations/chord-timer.ts
findings:
  critical: 0
  warning: 4
  info: 3
  total: 7
status: issues_found
---

# Phase 05: Code Review Report

**Reviewed:** 2026-05-14T00:00:00Z
**Depth:** standard
**Files Reviewed:** 10
**Status:** issues_found

## Summary

Reviewed all 10 source files for the chord change timer feature. The overall structure is sound: authentication is checked at every entry point, IDOR protection is present on the student detail page, and Zod validation runs server-side in the action. No critical security vulnerabilities were found.

Four warnings were identified. The most impactful is a navigation regression: the mobile nav routes teacher "Students" to `/dashboard` instead of `/dashboard/students`, giving teachers a different destination on mobile than desktop. The other warnings concern missing error handling — the server action has no `try/catch` around its database insert, and the client `handleSave` has no `catch` block, so a database failure produces no user-visible error and risks an unhandled rejection crashing the component tree.

---

## Warnings

### WR-01: Mobile nav teacher "Students" link points to wrong route

**File:** `src/components/dashboard/mobile-nav.tsx:24`
**Issue:** The teacher nav item for "Students" uses `href: "/dashboard"` (the dashboard overview), while the desktop sidebar correctly uses `href: "/dashboard/students"` (the roster list). On mobile, a teacher clicking "Students" lands on the overview page, not their student roster. Additionally, because the active-state logic for `"/dashboard"` uses an exact match (`pathname === "/dashboard"`), the Students item never highlights when the teacher is browsing `/dashboard/students/*` routes on mobile.

```tsx
// current (wrong)
const teacherNavItems = [
  { label: "Students", icon: Users, href: "/dashboard" },
  ...
];

// fix — match the sidebar
const teacherNavItems = [
  { label: "Students", icon: Users, href: "/dashboard/students" },
  ...
];
```

---

### WR-02: Unhandled database error in server action crashes instead of returning structured error

**File:** `src/app/dashboard/practice/actions.ts:29`
**Issue:** The `db.insert(...)` call is not wrapped in a `try/catch`. If the database is unavailable or the insert fails (constraint violation, connection timeout, etc.), the server action throws an unhandled exception. Next.js will return a 500 response to the client. The client in `chord-timer-client.tsx` awaits the result and checks `"error" in result`, but an uncaught throw from a server action does not resolve to `{ error: string }` — it rejects the promise, bypassing the structured error path entirely.

```ts
// fix
try {
  await db.insert(chordTimerScore).values({
    id: crypto.randomUUID(),
    userId: session.user.id,
    chordPair: parsed.data.chordPair,
    count: parsed.data.count,
  });
} catch (err) {
  console.error("Failed to save chord timer score:", err);
  return { error: "Failed to save score. Please try again." };
}

return { success: true };
```

---

### WR-03: Client handleSave has no catch block — server action throw crashes the component

**File:** `src/components/chord-timer/chord-timer-client.tsx:158-175`
**Issue:** `handleSave` uses `try/finally` with no `catch`. If the server action throws (as it will on a DB error — see WR-02), the error propagates out of the async function as an unhandled promise rejection. React does not catch unhandled async errors in event handlers; the error goes to `window.onerror`, potentially crashing the page. The `finally` block ensures `setIsSaving(false)` runs, but `setSaveError` is never called, leaving the user with no feedback.

Even after WR-02 is fixed in the action, network-level failures (e.g., the request never reaches the server) would still throw here.

```ts
async function handleSave() {
  setSaveError(null);
  setIsSaving(true);
  try {
    const result = await saveChordTimerScore(
      chordPairString,
      Number(countInput)
    );
    if ("error" in result) {
      setSaveError(result.error);
      return;
    }
    setPhase("saved");
    router.refresh();
  } catch (err) {
    console.error("handleSave error:", err);
    setSaveError("Something went wrong. Please try again.");
  } finally {
    setIsSaving(false);
  }
}
```

---

### WR-04: Save button not disabled when count input is empty — silently saves 0

**File:** `src/components/chord-timer/chord-timer-client.tsx:336`
**Issue:** The "Save score" button is only `disabled={isSaving}`. When `countInput` is `""` (the initial value), `Number("") === 0`, which passes server-side validation (`min(0)`). A user who hits Enter or clicks "Save score" without typing anything records a score of 0 with no warning. The success message then reads "Saved! 0 changes for Am → G" which is misleading since the user may have simply forgotten to enter their count.

```tsx
// fix — also disable when input is empty
<Button
  onClick={handleSave}
  disabled={isSaving || countInput === ""}
>
```

Additionally, the success message at line 363 renders `countInput` (the raw string) rather than the server-validated count. If the user types `"  5  "` with whitespace, the success message shows that raw value. Consider displaying `Number(countInput)` or fetching from server response.

---

## Info

### IN-01: chordPair server-side validation accepts arbitrary strings

**File:** `src/lib/validations/chord-timer.ts:6`
**Issue:** The schema validates only that `chordPair` is at least 3 characters, but does not verify that the value is an actual chord pair drawn from the chord library. A client that bypasses the UI (e.g., a direct fetch to the server action) could store arbitrary strings like `"AAAAAAAAAA"` or `"foo-bar"` in the database.

This has no security impact (data is scoped to the user's own account), but it means the teacher's student score view could render unexpected content. If out-of-scope for v1, document the deliberate choice.

---

### IN-02: formatChordPair splits on "-" but chord roots include "#" (no collision risk — worth a comment)

**File:** `src/lib/chords.ts:92-94`
**Issue:** `formatChordPair` works correctly because no chord `value` contains a hyphen. However, this implicit contract is not documented. If a future chord suffix ever includes a hyphen (e.g., `"add#11"`), the function would silently mis-split. A one-line comment noting the invariant would prevent future breakage.

```ts
// Chord values (e.g. "C#m", "Bmaj7") never contain "-", so splitting on "-" is safe.
export function formatChordPair(chordPair: string): string {
  return chordPair.split("-").join(" → ");
}
```

---

### IN-03: formatDate duplicated across three files

**File:** `src/components/chord-timer/chord-timer-client.tsx:40`, `src/app/dashboard/students/[studentId]/page.tsx:16`, `src/components/roster/score-history-table.tsx:10`
**Issue:** An identical `formatDate(date: Date): string` function is copy-pasted in at least three files (and also exists in `assignments/page.tsx` and `lessons/[id]/page.tsx` per wider codebase search). A shared utility at `src/lib/format.ts` would eliminate drift if the locale or format options ever need to change.

---

_Reviewed: 2026-05-14T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
