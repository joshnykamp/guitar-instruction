# Feature Landscape: Guitar Instruction Platform

**Domain:** Private guitar instruction — teacher-managed, student-facing lesson platform with interactive practice tools
**Researched:** 2026-05-10
**Confidence:** MEDIUM — based on public marketing pages, review aggregators, and App Store descriptions; internal UX details not always accessible

---

## Platform Landscape Summary

Platforms reviewed or researched: My Music Staff, Duet (formerly Music Teachers Helper), TrueFire, Guitareo, Soundslice, Yousician, Fretello, MakeMusic/SmartMusic, Tonebase, Guitar Tricks, JustinGuitar.

Two distinct platform archetypes exist:

1. **Studio management tools** (My Music Staff, Duet): scheduling, billing, attendance, lesson notes, student portal. Heavy on admin. Light on interactive learning.
2. **Self-directed learning platforms** (Fender Play, JustinGuitar, Guitar Tricks, Yousician): curated video curriculum, progress tracking, no teacher relationship. Heavy on content. No teacher customization.

This project occupies a distinct third category: **teacher-customized, structured lesson delivery with interactive practice tools**. Soundslice and SmartMusic are the closest comparisons, but neither combines all three pillars (teacher content management + student lesson access + interactive tools in one product).

---

## Table Stakes

Features users expect. Missing = product feels incomplete or unprofessional.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Teacher account creation | Entry point for the platform | Low | Standard auth flow |
| Student account creation / invite flow | Teachers expect to control their roster | Low-Med | Invite link or email invite; self-registration also needed |
| Student roster view for teachers | Teachers need to see all their students at a glance | Low | Simple list/table with student names, last active, assignments |
| Lesson creation with structured content | Core value — teachers create reusable lessons | Med | Must support: written notes, YouTube embed, tab (text/image/file), practice goals |
| Lesson assignment to students | Lessons are useless if teachers can't push them to students | Low-Med | Assign to one student or a group |
| Student lesson view | Students must be able to read/watch their assigned content | Low-Med | Clean, readable layout; YouTube embed must work inline |
| Mark lesson complete (student) | Students expect to signal completion | Low | Single button; persists per-student-per-lesson |
| Teacher view of student engagement | Teachers expect to see who viewed / completed what | Med | Per-lesson, per-student completion status |
| Authentication / session management | Expected security baseline | Low-Med | Login, logout, password reset |
| Dark mode UI | Called out as hard requirement in PROJECT.md | Low | Must be consistent throughout, not a toggle |

---

## Differentiators

Features that set this product apart. Not universally expected in v1, but create competitive advantage or meaningfully improve the experience.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Chord Change Timer with score persistence | No competing teacher platform bundles this; JustinGuitar has it but as standalone app, not integrated with teacher-assigned lessons | Med | Pick two chords, count changes in 60s, save score, trend over time per user. Needs persistence layer. |
| Fretboard Explorer / Quiz | Rare in teacher-managed platforms; typically only in self-directed apps (Yousician, Fretello) | Med | Two modes: explore (click fret to reveal note) and quiz (recall notes, get feedback). Stateless is fine per PROJECT.md. |
| Mixed tab format support | Real teachers use different workflows — some write ASCII tab, some photograph handwritten tab, some export files | Low | Accept text, image upload, or file download. Most platforms force one format. |
| Structured lesson with all content in one URL | Soundslice does this well for tab+video sync; but not combined with written notes + practice goals in one teacher-authored view | Med | The "complete lesson in one place" value prop from PROJECT.md is a real differentiator vs. teachers emailing PDFs + YouTube links separately. |
| YouTube-only video (no hosting) | Not a feature users will celebrate, but dramatically reduces teacher friction vs. platforms that require upload/transcode | Low | Teachers already use YouTube. The embed approach aligns with actual teacher behavior. |
| Teacher-created practice goals per lesson | Most platforms have generic "practice log" or attendance. Practice goals scoped to a specific lesson are uncommon. | Low-Med | Simple text field(s) or checklist items on the lesson. Students can mark them done. |
| Group lesson assignment | Saves teacher time when multiple students are on the same material | Low-Med | Assign one lesson to a named group or set of students at once |

---

## Anti-Features

Features to deliberately NOT build in v1. Risk of scope creep, premature complexity, or solving problems that don't exist yet.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Built-in video hosting / recording | Storage cost, transcoding complexity, CDN setup, DMCA exposure — adds weeks of infra work with no pedagogical advantage over YouTube | YouTube embeds only; well-documented and free |
| Live video lessons / real-time chat | This is a different product (TakeLessons, Zoom, Lessonface). Adds WebRTC, moderation, scheduling coordination. | Out of scope per PROJECT.md |
| Billing / payment processing | Adds financial liability, Stripe integration, invoicing, receipts, tax handling. My Music Staff and Duet do this; this project does not need it | Free to all users in v1 per PROJECT.md |
| Mobile native app (iOS/Android) | React Native or native adds build/deploy complexity and separate release cycle | Browser-first; responsive design is enough |
| Guitar Pro / tab playback engine | AlphaTab or similar adds significant bundle size and licensing risk; teachers don't universally need it | Text tabs + images + file downloads covers 95% of use cases |
| AI-powered feedback / pitch detection | Yousician and Fretello do this with native audio processing. Requires microphone access, ML model, significant UX work | Not in scope; interactive tools (chord timer, fretboard quiz) are simpler and valuable without audio input |
| Marketplace / teacher discovery | TakeLessons and Lessonface are marketplace products. This is a private platform for existing teacher-student relationships | Invite or self-register with teacher code, not a marketplace |
| Public resource access (no login) | Per PROJECT.md: all features require account; chord timer saves scores so login is already required | Auth wall on all routes |
| Social / community features | Comments, likes, forums — adds moderation burden and is out of scope for a private teacher-student platform | Keep it private and 1:1 or 1:class |
| Automated progress analytics / dashboards | Fancy charts take weeks and the core data (viewed, completed) is sufficient for v1 | Simple boolean completion state is enough; analytics can come later |
| Certification / badge system | Gamification adds product design complexity without clear teacher demand | Not in scope for v1 |
| Practice log (open-ended) | A free-form practice journal sounds useful but adds a separate content type with ambiguous student workflow | Practice goals on the lesson itself are more focused and actionable |

---

## Feature Dependencies

```
Auth (teacher + student accounts)
  └── Student roster (teacher must have students to manage)
       └── Lesson creation (teacher must exist to author)
            └── Lesson assignment (lesson must exist before assigning)
                 └── Student lesson view (assignment must exist)
                      └── Mark complete (student must see lesson)
                           └── Teacher engagement view (completion state must exist)

Chord Change Timer
  └── Auth (scores saved per user — requires identity)
       └── Score persistence (timer score requires a data store)

Fretboard Tool
  └── Auth (access gated per PROJECT.md)
  (stateless — no other dependencies)

YouTube embed
  └── Lesson creation (embed URL is a lesson content field)
```

---

## MVP Recommendation

Prioritize (strict ordering by dependency and user impact):

1. **Auth + accounts** — Teacher and student registration/login. Invite flow for students.
2. **Student roster** — Teacher views and manages their students.
3. **Lesson CRUD** — Create, edit, delete lessons with all content types (notes, YouTube, tab, practice goals).
4. **Lesson assignment** — Assign to one student or a group.
5. **Student lesson view** — Students see their assigned lessons, with all content rendered cleanly.
6. **Mark complete + teacher engagement view** — Students mark done; teachers see who has completed what.
7. **Chord Change Timer** — With score persistence per user.
8. **Fretboard Explorer + Quiz** — Stateless, can be built independently of everything above.

Defer:
- Group management (can start with individual assignment; groups add complexity to auth model)
- Lesson templates / reuse across students (useful but not blocking v1)
- Email notifications (manually checking is fine in v1)
- Any analytics beyond completion boolean

---

## Platform-Specific Notes

**My Music Staff / Duet** — Strong on admin (billing, scheduling, attendance). Lesson notes and file sharing exist but are secondary. Student portal is functional but not optimized for lesson consumption. Neither has interactive practice tools.

**Soundslice** — Closest to the tab+video-sync use case. Teachers share links. No chord timer, no fretboard tool, no practice goals. Lesson authoring is powerful but complex. This project should not try to replicate Soundslice's tab player; downloadable files + text tab are sufficient.

**JustinGuitar** — Has a dedicated chord change timer in its app. It's a standalone utility with no teacher-student relationship or lesson context. This project integrates that tool into a platform where teacher can assign relevant practice.

**Yousician / Fretello** — Real-time audio feedback is their core differentiator. Out of scope and expensive to build. The fretboard quiz replaces the need for real-time audio by using a visual memory model.

**TrueFire** — Synced tab + video is their standout feature. Beyond this project's scope for v1, but worth noting as a future direction.

---

## Sources

- My Music Staff official website: https://www.mymusicstaff.com/features (MEDIUM confidence)
- Duet (formerly Music Teachers Helper): https://www.duetpartner.com/ (MEDIUM confidence)
- TrueFire app description (WebFetch): MEDIUM confidence
- Guitareo feature description (WebFetch): MEDIUM confidence
- Soundslice official website: https://www.soundslice.com/ (HIGH confidence — detailed feature descriptions)
- Yousician feature description (WebFetch): MEDIUM confidence
- Fretello feature description (WebFetch): MEDIUM confidence
- MakeMusic/SmartMusic feature description: https://makemusic.com/ (MEDIUM confidence)
- Tonebase feature description (WebFetch): MEDIUM confidence
- Capterra music school software category overview (WebFetch): MEDIUM confidence
- PROJECT.md constraints inform anti-feature decisions directly (HIGH confidence — first-party)
