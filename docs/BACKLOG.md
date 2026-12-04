# Product Backlog

Story points use a Fibonacci scale (1, 2, 3, 5, 8). Status legend: ✅ done · 🟡 in progress · ⬜ planned.
Each story follows *As a `<role>`, I want `<goal>`, so that `<benefit>`*.

---

## Epic A — Identity & Access  *(Sprint 0)*

| ID | Story | Pts | Status | Acceptance criteria |
|----|-------|-----|--------|---------------------|
| A1 | As a visitor, I want to register as a student or instructor, so that I can use the platform. | 3 | ✅ | Email unique; password ≥ 6 chars; role chosen; session created; redirect to dashboard. |
| A2 | As a user, I want to log in/out securely, so that my account is protected. | 3 | ✅ | Wrong credentials rejected; JWT in httpOnly cookie; logout clears session. |
| A3 | As the system, I want role-based route protection, so that users only access what they should. | 3 | ✅ | Unauthed → `/login`; non-admin blocked from `/admin`; enforced in proxy + server. |

## Epic B — Core LMS  *(Sprint 1)*

| ID | Story | Pts | Status | Acceptance criteria |
|----|-------|-----|--------|---------------------|
| B1 | As an instructor, I want to create and edit courses, so that I can offer content. | 5 | ✅ | Title/desc/category/level saved; draft vs published; only owner can edit. |
| B2 | As an instructor, I want to add modules, lessons, and materials, so that students can learn. | 5 | ✅ | Materials support VIDEO/PDF/DOC/NOTE/LINK (URL + file upload + notes); text stored for RAG. |
| B3 | As a student, I want to browse and enroll in courses, so that I can start learning. | 3 | ✅ | Catalog lists published courses; enroll once; appears on dashboard. |
| B4 | As a student, I want to mark lessons complete, so that my progress updates. | 3 | ✅ | Completion persists; course % recomputed; XP awarded; certificate at 100%. |
| B5 | As an instructor, I want to gate enrollment, so my course can be class/institution-exclusive. | 5 | ✅ | Policy OPEN/CODE + optional email-domain restriction; student ID captured at join; switchable back to Open. |
| B6 | As an instructor, I want a roster of my students, so I can see who's enrolled. | 2 | ✅ | Name, email, student ID, progress, join date — scoped to the course owner/admin only. |

## Epic C — Assessment  *(Sprint 2)*

| ID | Story | Pts | Status | Acceptance criteria |
|----|-------|-----|--------|---------------------|
| C1 | As an instructor, I want to create quizzes with MCQ/True-False/Short questions. | 5 | ✅ | Questions stored with options, answer, points, difficulty; publish gating. |
| C2 | As a student, I want to take a quiz and get an automatic score. | 5 | ✅ | Objective auto-graded; SHORT graded by AI; per-question feedback + explanations stored. |
| C3 | As an instructor, I want to create assignments and review submissions. | 5 | ✅ | Due dates; one submission per student (text + file); grade + feedback. |

## Epic D — AI Intelligence  *(Sprint 3)*  ⭐ differentiators

| ID | Story | Pts | Status | Acceptance criteria |
|----|-------|-----|--------|---------------------|
| D1 | As an instructor, I want AI to generate questions from materials, so I save time. | 8 | ✅ | N questions generated from course material via Gemini; editable/deletable after. |
| D2 | As a student, I want an AI tutor that answers from my course materials (RAG). | 8 | ✅ | Gemini embeddings + cosine retrieval; answers cite real material excerpts; persisted chat. |
| D3 | As a student, I want recommendations based on my performance. | 5 | ✅ | Weak topics from wrong quiz answers + recent score → AI suggestions on dashboard & path. |
| D4 | As a student, I want an adaptive learning path. | 5 | ✅ | Lesson timeline with done/current/locked; weak topics flagged; AI focus panel. |

## Epic E — Engagement & Insight  *(Sprint 4)*

| ID | Story | Pts | Status | Acceptance criteria |
|----|-------|-----|--------|---------------------|
| E1 | As a student, I want XP, levels, badges, and streaks, so I stay motivated. | 5 | ✅ | XP economy + level curve; badges on triggers; daily streak on login; profile hub. |
| E2 | As a student, I want a leaderboard, so I can compare with peers. | 2 | ✅ | Ranked by XP with podium; levels/streaks; current user highlighted. |
| E3 | As a user, I want analytics dashboards, so I understand performance. | 5 | ✅ | Recharts: avg score/quiz + progress distribution; at-risk students list. |
| E4 | As a student, I want a discussion forum, so I can ask and answer questions. | 3 | ✅ | Threads + replies per course; pin (instructor) + delete (author/owner); XP. |
| E5 | As a student, I want a certificate on completion, so I can prove achievement. | 3 | ✅ | Auto-issued at 100%; unique serial; printable certificate page. |

---

### Velocity snapshot
- **Sprint 0 (committed 12 pts):** A1, A2, A3 + foundation (DB, design system, AI abstraction) — ✅ delivered.
- Remaining backlog: ~80 pts across Sprints 1–4.
