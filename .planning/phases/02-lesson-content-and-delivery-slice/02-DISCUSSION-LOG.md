# Phase 2: Lesson Content and Delivery Slice - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-11
**Phase:** 02-lesson-content-and-delivery-slice
**Areas discussed:** Lesson section types, Lesson builder UX, Assignment flow, Student lesson view

---

## Lesson Section Types

| Option | Description | Selected |
|--------|-------------|----------|
| YouTube URL | Teacher pastes URL; app extracts embed ID and renders iframe | ✓ |
| Full iframe embed code | Teacher pastes raw `<iframe>` from YouTube | |
| Text tabs only | ASCII tab notation in Phase 2 | |
| Text + Guitar Pro files | Text tabs + `.gp`/`.gpx` file upload via UploadThing | ✓ |
| Text + image + Guitar Pro | All three tab formats | |
| Fixed section order | Creation order is final | ✓ |
| Reorderable sections | Drag-and-drop or up/down arrows | |

**User's choices:** YouTube URL extraction; text + Guitar Pro file upload for tabs; fixed section order.
**Notes:** Image upload for tabs explicitly deferred to a later phase.

---

## Lesson Builder UX

| Option | Description | Selected |
|--------|-------------|----------|
| Add-section flow (Option A) | Start with title, click "Add section" to pick type and fill in sequentially | ✓ |
| All-in-one form (Option B) | Single form with all fields visible at once | |

**User's choice:** Option A — add-section flow.
**Notes:** Supports multiple sections of any type in any combination.

---

## Assignment Flow

| Option | Description | Selected |
|--------|-------------|----------|
| From lesson only (Option A) | Assign button on the lesson detail page | |
| From assignments page only (Option B) | Dedicated assignments page | |
| Both entry points (Option C) | Assign from lesson detail AND from dedicated assignments page | ✓ |
| Scope to teacher's roster | Student picker shows only teacher's connected students | ✓ |
| Show all students | Student picker shows all registered students | |
| Add student by email (Phase 2 convenience) | Direct teacherStudent row creation for testing; Phase 3 replaces with invite flow | ✓ |

**User's choice:** Option C (both entry points); roster-scoped; add-student-by-email for Phase 2.
**Notes:** Phase 3 replaces the email-link convenience with proper invite/join-code flow.

---

## Student Lesson View

| Option | Description | Selected |
|--------|-------------|----------|
| Single scrolling page | All sections stacked, scroll to read | |
| Tabbed sections | Each section type gets its own tab | ✓ |
| Mark complete — bottom of lesson only | Button at the end of the lesson detail page | |
| Mark complete — lesson list only | Button on the index/list page | |
| Mark complete — both places | Button on lesson detail AND on lesson list card | ✓ |

**User's choice:** Tabbed sections; mark-complete button on both lesson detail and lesson list.
**Notes:** After marking complete, button changes to "✓ Completed" state with timestamp.

---

## Claude's Discretion

- Notes section: simple textarea or light markdown — planner picks simplest approach
- Practice goals: single textarea or bulleted list input — planner decides
- Empty state copy for "no students in roster yet"

## Deferred Ideas

- Image uploads for tab sections
- Bulk lesson assignment (multiple students at once)
- Email notifications on lesson assignment (v2 NOTF-02)
- Drag-and-drop section reordering
