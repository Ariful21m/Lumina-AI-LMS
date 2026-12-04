# Sprint & Release Plan

## Scrum setup

| Role | Who | Responsibility |
|------|-----|----------------|
| Product Owner | Wafial Hasnat Laisa | Owns & prioritizes the backlog, accepts stories |
| Scrum Master | Ariful Islam | Removes blockers, facilitates ceremonies |
| Developer | Md. Taifur Hossain | Implementation, testing |

**Ceremonies:** Sprint Planning (start) · Daily Stand-up · Sprint Review (demo) · Retrospective (end).
**Iteration length:** 1 week per sprint (course timeline).

## Definition of Done (DoD)
A story is *Done* when:
1. Code implements all acceptance criteria.
2. `npm run build` and `npm run typecheck` pass with no errors.
3. The feature is reachable in the UI and works with seeded data.
4. Role-based access is respected.
5. Docs/backlog status updated.

## Release roadmap

| Sprint | Goal | Stories | Status |
|--------|------|---------|--------|
| **0 — Foundation** | A runnable, secure, beautifully-styled skeleton with the AI engine in place. | A1–A3 + infra | ✅ Done |
| **1 — Core LMS** | Create courses & materials; enroll; track lesson progress. | B1–B4 | ✅ Done |
| **2 — Assessment** | Quizzes with auto-grading; assignments. | C1–C3 | ✅ Done |
| **3 — AI features** | Question generation, RAG tutor, recommendations, adaptive path. | D1–D4 | ✅ Done |
| **4 — Engagement** | Gamification, leaderboard, analytics, forum, certificates. | E1–E5 | ✅ Done |

## Sprint 0 review (completed)
**Delivered:**
- Secure auth (register/login/logout), JWT cookies, bcrypt, RBAC via proxy + server guards.
- Database schema (20+ models) on SQLite/Prisma, seeded with the real team & a sample SE course.
- AI provider abstraction: offline **Mock** (with lexical embeddings for real RAG) + **Gemini** with graceful fallback.
- Design system (tokens, components) + responsive app shell + role-aware dashboards + marketing site.

**Retrospective notes:**
- *Went well:* provider-interface pattern means AI works offline and online with zero code change.
- *Adjusted:* pinned Prisma 6 after Prisma 7's breaking driver-adapter change; renamed `middleware.ts` → `proxy.ts` per Next 16.
- *Next:* begin Epic B (Core LMS).

## Sprint 1 review (completed)
**Delivered:**
- Course catalog with enrollment; role-aware "courses you teach" vs "available courses".
- Course workspace: curriculum tree, progress bar, enroll/continue, owner Manage controls.
- Lesson viewer: renders VIDEO (embed/upload)/PDF/DOC/NOTE/LINK materials, mark-complete (+XP), prev/next, lesson sidebar.
- Instructor builder: create course → add modules/lessons/materials (URL, file upload, or notes), publish/unpublish, delete.
- Admin panel (3rd actor): user list with role changes & deletion, all-courses management.
- Progress tracking: lesson completion recomputes course %, awards XP/badges, issues certificate at 100%.
- **Live Gemini AI** enabled (`gemini-2.5-flash` + `gemini-embedding-001`); **dark theme** added (toggle + no-flash + persistence).

**Retrospective notes:**
- *Went well:* server-action forms keep mutations simple and progressively enhanced.
- *Adjusted:* corrected Gemini model names (user's key 429'd on `gemini-2.0-flash`; `text-embedding-004` 404'd) → `gemini-2.5-flash` / `gemini-embedding-001`.
- *Next:* Epic C (Assessment) — quizzes, auto-grading, assignments.

## Sprint 2 review (completed)
**Delivered:**
- Quiz builder: adaptive question form (MCQ / True-False / Short), publish gating, question list/delete.
- Quiz taking: all-questions form; auto-grading of objective questions (exact match) + **AI grading of short answers** (Gemini), with stored per-answer feedback.
- Results page: score ring, pass/perfect states, per-question review with correct answers, explanations, and AI feedback.
- Assignments: instructor create (due date, points) + submissions list with grade/feedback; student submit (text + file upload) with XP.
- Gamification hooks: quiz pass/perfect XP + Quiz Ace badge; assignment-submit XP.
- Assessments surfaced on the course workspace; quiz/assignment management on the builder page.

**Retrospective notes:**
- *Went well:* AI short-answer grading verified end-to-end on the live key (full marks + accurate written feedback).
- *Next:* Epic D (AI features) — question generation, RAG tutor, recommendations, adaptive paths.

## Sprint 3 review (completed)
**Delivered:**
- AI question generation: quiz editor pulls course material text → Gemini → editable questions.
- RAG tutor (`/tutor`): Gemini embeddings + cosine retrieval over course materials; grounded answers with cited excerpts; persisted chat sessions; lazy index with dimension-mismatch rebuild.
- Recommendations: weak topics from wrong quiz answers + recent score → Gemini suggestions, shown on dashboard & learning path with a refresh button.
- Adaptive learning path (`/path`): lesson timeline (done/current/locked), weak-topic "Review" flags, AI focus panel.

**Retrospective notes:**
- *Verified live on the Gemini key:* tutor answered the waterfall question grounded in the seeded notes with 4 real source excerpts; generated 4 material-based questions; recommendations adapted to a high scorer (advanced next steps).
- *Cleanup:* re-seeded to remove test artifacts (stray lesson/module from eval-driven form submits).
- *Next:* Epic E (Engagement) — gamification UI, leaderboard, analytics, forum, certificates.

## Sprint 4 review (completed) — final sprint
**Delivered:**
- Gamification UI: profile hub with level ring, XP-to-next, streak, earned/locked badges, XP activity log, edit profile; daily streak updates on login.
- Leaderboard: top learners by XP with podium, levels & streaks, current user highlighted.
- Analytics (Recharts): avg score per quiz (bar), progress distribution (donut), at-risk students list; instructor & admin scopes.
- Discussion forum: per-course threads + replies, pin (instructor), delete (author/owner), XP rewards.
- Certificates: auto-issued at 100% completion; list + printable certificate page (name, course, instructor, date, serial).

**Verified live:** created/deleted forum thread + reply; completed a course → certificate auto-issued and rendered; profile showed 300 XP + 2 badges + full XP log; leaderboard ranked correctly; analytics donut rendered with correct stats.

**Project complete:** all 12 proposal features delivered across 5 sprints (0–4) plus enrollment gating & roster. Build + typecheck green throughout.
