---
status: partial
phase: 02-lesson-content-and-delivery-slice
source: [02-VERIFICATION.md]
started: 2026-05-11T00:00:00Z
updated: 2026-05-11T00:00:00Z
---

## Current Test

[awaiting human testing]

## Tests

### 1. Full lesson creation flow with all section types
expected: Teacher can create a lesson, add notes, YouTube embed (with thumbnail preview), ASCII tab, Guitar Pro file upload, and practice goals — all sections appear on the lesson detail page in order
result: [pending]

### 2. Assignment form pre-population via ?lesson= param
expected: Navigating from lesson detail "Assign to student" link pre-populates the lesson selector on the assignments page
result: [pending]

### 3. Student tabbed view with partial section type presence
expected: When a lesson has only notes and YouTube sections, only "Notes" and "Video" tabs appear — no empty Tab entries for tab or goals
result: [pending]

### 4. Mark-complete optimistic update
expected: Clicking "Mark as Complete" shows a Loader2 spinner immediately, then renders the emerald "Completed" badge with timestamp without a page reload
result: [pending]

### 5. Delete lesson dialog flow
expected: Clicking "Delete Lesson" on the detail page opens a shadcn Dialog with confirmation copy; confirming deletes the lesson and redirects to /dashboard/lessons
result: [pending]

### 6. Sidebar active state navigation
expected: Active nav item highlights based on current pathname — /dashboard/lessons shows Lessons active, /dashboard/assignments shows Assignments active; exact match for /dashboard
result: [pending]

## Summary

total: 6
passed: 0
issues: 0
pending: 6
skipped: 0
blocked: 0

## Gaps
