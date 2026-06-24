# Requirements: Guitar Instruction Platform

**Defined:** 2026-05-10
**Core Value:** A teacher can share a complete, structured lesson with a student in one place — video, tab, notes, and practice goals — and track whether the student engaged with it.

## v1 Requirements

### Authentication

- [x] **AUTH-01**: User can sign up with email and password
- [x] **AUTH-02**: User can sign in with Google OAuth
- [x] **AUTH-03**: User can reset password via email link
- [x] **AUTH-04**: User session persists across browser refresh
- [x] **AUTH-05**: User can log out from any page
- [x] **AUTH-06**: Teacher role and student role are distinct at the account level

### Roster

- [ ] **ROST-01**: Teacher can invite a student via a shareable invite link
- [ ] **ROST-02**: Student can self-register and connect to a teacher using a join code
- [ ] **ROST-03**: Teacher can view their full student roster
- [ ] **ROST-04**: Teacher can remove a student from their roster
- [ ] **ROST-05**: Teacher can view a specific student's chord timer score history

### Lessons

- [x] **LESS-01**: Teacher can create a lesson with a title and ordered sections
- [x] **LESS-02**: Teacher can add written notes/instructions as a lesson section
- [x] **LESS-03**: Teacher can embed a YouTube video as a lesson section
- [x] **LESS-04**: Teacher can add tab notation (text, image upload, or file upload) as a lesson section
- [x] **LESS-05**: Teacher can add practice goals as a lesson section
- [x] **LESS-06**: Teacher can edit and delete their own lessons
- [x] **LESS-07**: Teacher can assign a lesson to an individual student
- [x] **LESS-08**: Teacher can view a history of all lesson assignments (who received what)

### Student View

- [x] **STUD-01**: Student can view a list of lessons assigned to them
- [x] **STUD-02**: Student can open and read a full lesson (notes, video, tabs, practice goals)
- [x] **STUD-03**: Student can mark a lesson as complete
- [x] **STUD-04**: Student can view their own chord timer score history

### Progress Tracking

- [x] **PROG-01**: Teacher can see which students completed each lesson and when
- [x] **PROG-02**: Teacher can view a per-student summary of all assigned lessons and their completion status

### Chord Timer

- [ ] **CHOR-01**: Logged-in user can choose a chord pair (2 chords) for a timer session
- [ ] **CHOR-02**: Logged-in user can choose a chord sequence (3–4 chords) for a timer session
- [ ] **CHOR-03**: Timer runs for 60 seconds; user counts chord changes manually
- [ ] **CHOR-04**: After timer ends, user enters their count and saves the session
- [ ] **CHOR-05**: Score is saved with chord pair/sequence, count, and timestamp
- [ ] **CHOR-06**: User can view their score history grouped by chord combination
- [ ] **CHOR-07**: Chord picker includes full standard library (majors, minors, 7ths, common chord types)

### Fretboard Tool

- [ ] **FRET-01**: Logged-in user can view a standard 6-string, 12-fret guitar neck
- [ ] **FRET-02**: In explore mode, user can click any fret position to reveal the note name
- [ ] **FRET-03**: In quiz mode, fretboard is blank and user types or selects a note for each position
- [ ] **FRET-04**: Quiz mode gives immediate right/wrong feedback per answer
- [ ] **FRET-05**: User can switch between explore and quiz mode within the same session

### User Admin

- [ ] **ADMIN-01**: Admin can view a list of all user accounts with name, email, role, and last-active timestamp
- [ ] **ADMIN-02**: Admin can change a user's role (teacher ↔ student)
- [ ] **ADMIN-03**: Admin can suspend (disable login) or permanently delete a user account
- [ ] **ADMIN-04**: Admin can update the email address or reset the password for any user
- [ ] **ADMIN-05**: Admin dashboard is protected — only accounts with the admin role can access it

### Lesson Conversations

- [ ] **CONV-01**: Student can post a text question on a lesson assigned to them
- [ ] **CONV-02**: Teacher receives an email notification when a student posts a question on one of their lessons
- [ ] **CONV-03**: Teacher can reply to a student question with text and/or a YouTube video link
- [ ] **CONV-04**: Student and teacher can both view the full conversation thread for a lesson
- [ ] **CONV-05**: Conversation threads are scoped — only the lesson owner (teacher) and the assigned student can see them

### UI

- [x] **UI-01**: All pages use a modern dark theme (dark backgrounds, appropriate contrast)
- [x] **UI-02**: Layout is responsive and usable on desktop and mobile browsers

## v2 Requirements

### Notifications

- **NOTF-01**: Teacher receives email when a student completes a lesson
- **NOTF-02**: Student receives email when a new lesson is assigned to them

### Group Assignment

- **GRUP-01**: Teacher can create student groups
- **GRUP-02**: Teacher can assign a lesson to an entire group at once

### Progress Analytics

- **ANLT-01**: Teacher can view a dashboard with completion rates across all students
- **ANLT-02**: Student can see a visual improvement chart for chord timer scores

### Fretboard Progress

- **FRET-06**: Quiz mode tracks per-fret accuracy over time
- **FRET-07**: User can see a heat map of which positions they get wrong most often

## Out of Scope

| Feature | Reason |
|---------|--------|
| Video hosting / upload | Storage, transcoding, CDN cost and complexity — YouTube embeds only |
| Live lessons / video calls | Separate product; out of scope for v1 |
| Public access (no login) | Resources require an account; saves chord timer scores per user |
| Monetization / billing | Free for all users in v1 |
| Mobile apps | Browser-only in v1; architecture kept clean for future |
| Real-time chat / messaging | Non-lesson threads out of scope; lesson Q&A handled in Phase 10 |
| Guitar Pro / interactive tab playback | Tabs are text, images, or file downloads only |
| Admin panel | No platform moderation in v1 |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 1 | Complete |
| AUTH-02 | Phase 1 | Complete |
| AUTH-03 | Phase 1 | Complete |
| AUTH-04 | Phase 1 | Complete |
| AUTH-05 | Phase 1 | Complete |
| AUTH-06 | Phase 1 | Complete |
| ROST-01 | Phase 3 | Pending |
| ROST-02 | Phase 3 | Pending |
| ROST-03 | Phase 3 | Pending |
| ROST-04 | Phase 3 | Pending |
| ROST-05 | Phase 3 | Pending |
| LESS-01 | Phase 2 | Complete |
| LESS-02 | Phase 2 | Complete |
| LESS-03 | Phase 2 | Complete |
| LESS-04 | Phase 2 | Complete |
| LESS-05 | Phase 2 | Complete |
| LESS-06 | Phase 2 | Complete |
| LESS-07 | Phase 2 | Complete |
| LESS-08 | Phase 2 | Complete |
| STUD-01 | Phase 2 | Complete |
| STUD-02 | Phase 2 | Complete |
| STUD-03 | Phase 2 | Complete |
| STUD-04 | Phase 2 | Complete |
| PROG-01 | Phase 4 | Complete |
| PROG-02 | Phase 4 | Complete |
| CHOR-01 | Phase 5 | Pending |
| CHOR-02 | Phase 5 | Pending |
| CHOR-03 | Phase 5 | Pending |
| CHOR-04 | Phase 5 | Pending |
| CHOR-05 | Phase 5 | Pending |
| CHOR-06 | Phase 5 | Pending |
| CHOR-07 | Phase 5 | Pending |
| FRET-01 | Phase 6 | Pending |
| FRET-02 | Phase 6 | Pending |
| FRET-03 | Phase 6 | Pending |
| FRET-04 | Phase 6 | Pending |
| FRET-05 | Phase 6 | Pending |
| CONV-01 | Phase 10 | Pending |
| CONV-02 | Phase 10 | Pending |
| CONV-03 | Phase 10 | Pending |
| CONV-04 | Phase 10 | Pending |
| CONV-05 | Phase 10 | Pending |
| UI-01 | Phase 1 | Complete |
| UI-02 | Phase 1 | Complete |

**Coverage:**
- v1 requirements: 44 total
- Mapped to phases: 44
- Unmapped: 0

---
*Requirements defined: 2026-05-10*
*Last updated: 2026-05-10 after roadmap creation*
