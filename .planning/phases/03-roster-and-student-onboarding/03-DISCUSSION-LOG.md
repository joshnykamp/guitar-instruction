# Phase 3: Roster and Student Onboarding - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-11
**Phase:** 3-roster-and-student-onboarding
**Areas discussed:** Invite & join code design, Token storage, Roster UI, Score history in Phase 3

---

## Invite & Join Code Design

### Same token or two separate flows?

| Option | Description | Selected |
|--------|-------------|----------|
| Same token, two UX forms | One token per invite. URL wraps the token; join code is the token itself for manual entry. | ✓ (Claude) |
| Two separate flows | Invite link is one-use URL; join code is a separate persistent/reusable short code. | |
| You decide | Claude picks based on simplicity. | ✓ (user chose this) |

**User's choice:** You decide  
**Notes:** Claude chose "same token, two UX forms" — simpler schema, one redemption flow, one DB table.

---

### Does the invite expire?

| Option | Description | Selected |
|--------|-------------|----------|
| Expires (7 days) | Invite expires after 7 days. Teacher generates a new one. | ✓ |
| Never expires | One persistent join code per teacher. | |
| You decide | Claude picks. | |

**User's choice:** Expires (7 days)

---

### One active invite at a time or multiple?

| Option | Description | Selected |
|--------|-------------|----------|
| One active invite at a time | Generating a new invite invalidates the previous one. | ✓ |
| Multiple active invites | Each generate creates a new invite; old ones remain valid. | |
| You decide | Claude picks. | |

**User's choice:** One active invite at a time

---

### Auto-add on redemption or approval step?

| Option | Description | Selected |
|--------|-------------|----------|
| Auto-add on redemption | Student redeems → immediately added to roster. No approval. | ✓ |
| Student confirms then added | Confirmation screen before insertion. | |
| You decide | Claude picks. | |

**User's choice:** Auto-add on redemption

---

## Token Storage

### Where to store tokens?

| Option | Description | Selected |
|--------|-------------|----------|
| New teacherInvite table | id, teacherId, token (UUID), code (6-char), expiresAt, usedAt, createdAt. | ✓ |
| Reuse Better Auth verification table | Namespace identifier as 'invite:teacherId'. Couples to BA schema. | |
| You decide | Claude picks. | |

**User's choice:** New teacherInvite table

---

### Join code format?

| Option | Description | Selected |
|--------|-------------|----------|
| Short alphanumeric 6 chars (e.g. ABC123) | Easy to type. Fine for low volume. | ✓ |
| Full UUID in URL only | No human-typeable code. Simpler schema. | |
| Medium code 8 chars (e.g. XK7M-Q2N4) | More collision-resistant, harder to type. | |

**User's choice:** Short alphanumeric 6 chars

---

### Join flow: must be logged in first, or code at registration?

| Option | Description | Selected |
|--------|-------------|----------|
| Must be logged in first | Register normally, then enter code on a 'Join a teacher' page. | |
| Code at registration | Registration has optional 'Join code' field. One step for student. | |
| You decide | Claude picks. | ✓ (user chose this) |

**User's choice:** You decide  
**Notes:** Claude chose code redeemable at registration AND as a logged-in join page. `/join/[code]` handles both: logged-in → direct redemption; not logged in → redirect to registration with code pre-filled.

---

### Duplicate join behavior?

| Option | Description | Selected |
|--------|-------------|----------|
| Show 'Already connected' message + redirect | Friendly message, no error. | ✓ |
| Silent redirect to dashboard | No message. | |

**User's choice:** Show 'Already connected' message

---

## Roster UI

### Roster layout?

| Option | Description | Selected |
|--------|-------------|----------|
| Table rows | Each student is a row with name, email, joined date, action buttons. | |
| Student cards (grid) | Each student is a profile tile. More visual. | ✓ |
| You decide | Claude picks. | |

**User's choice:** Student cards (grid)

---

### Card content and actions?

| Option | Description | Selected |
|--------|-------------|----------|
| Name + email + joined date + View scores + Remove | Full info with two actions. | |
| Name + avatar + email + Remove only (no scores link yet) | Minimal — no scores link until Phase 5. | ✓ |
| You decide | Claude picks. | |

**User's choice:** Name + avatar + email + Remove only (no scores link on cards in Phase 3)  
**Notes:** Student card links to a student detail page; the detail page has the score history stub.

---

### Invite UI position?

| Option | Description | Selected |
|--------|-------------|----------|
| Top of roster page, above student list | One block with copy button, 6-char code, expiry, Regenerate button. | ✓ |
| Separate Invite tab or section | Roster has Students tab and Invite tab. | |
| You decide | Claude picks. | |

**User's choice:** Top of roster page, above the student list

---

### Remove student action?

| Option | Description | Selected |
|--------|-------------|----------|
| Confirmation dialog before removing | shadcn Dialog: 'Remove [Name] from your roster? This won't delete their account.' | ✓ |
| Inline button, no confirmation | Single click removes. Fast but no undo. | |

**User's choice:** Confirmation dialog before removing

---

## Score History in Phase 3

### What should Phase 3 deliver for ROST-05?

| Option | Description | Selected |
|--------|-------------|----------|
| Stub page with empty state | /dashboard/students/[studentId]/scores or section on detail page. Empty table structure. | ✓ |
| Skip entirely in Phase 3 | Leave unbuilt; Phase 5 adds it. | |
| You decide | Claude picks. | |

**User's choice:** Stub page with empty state

---

### Where does teacher navigate to the score history?

| Option | Description | Selected |
|--------|-------------|----------|
| From student detail page (/dashboard/students/[studentId]) | Detail page shows student info + Score history section (stub in P3, real in P5). | ✓ |
| Direct link to /dashboard/students/[studentId]/scores | Score history is its own route. No intermediate detail page. | |

**User's choice:** From the student detail page (separate page per student)

---

## Claude's Discretion

- Invite link and join code are the same token (user deferred this)
- Join flow entry points — code at registration AND logged-in join page (user deferred this)
- Code generation: exclude visually ambiguous characters (0/O/1/I/l) for better manual entry
- Empty state copy for roster with no students yet
- Join success message wording after redemption
- shadcn Avatar component for student cards (already available)

## Deferred Ideas

- Email notification when student joins (v2 — NOTF-01 scope)
- Teacher approval step before student joins
- Multiple active invite links
- Bulk student operations
- Student search/filter on roster
