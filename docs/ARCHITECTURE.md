# Architecture

## Tech stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript | One codebase for UI + server; Server Components & Actions |
| Styling | Tailwind CSS v4 (CSS-first `@theme`) | Fast, consistent, token-driven design system |
| Database | SQLite + Prisma 6 ORM | Zero-config, free, no server to run; type-safe queries |
| Auth | Custom JWT (`jose`) + httpOnly cookie + `bcryptjs` | Full control of RBAC; no paid identity service |
| AI | Provider interface → Mock or Google Gemini (free tier) | Free, offline-capable, swappable |
| RAG | Gemini embeddings (or lexical mock) + cosine similarity in SQLite | No paid vector database |
| Charts | Recharts | Analytics dashboards |
| Icons | lucide-react | Consistent iconography |

## Request flow & security
```
Browser → proxy.ts (edge JWT check, route gating)
        → Server Component / Server Action (await getCurrentUser → Prisma)
        → SQLite
```
- **proxy.ts** does a fast, edge-safe JWT verify (no DB) for optimistic route protection.
- **Server guards** (`requireUser`, `requireRole`) re-check on the server before any data access.
- Passwords hashed with bcrypt; sessions are signed JWTs in `httpOnly`, `sameSite=lax` cookies.

## AI provider abstraction
`src/lib/ai/` defines one `AIProvider` interface with five capabilities:
`generateQuestions`, `tutorAnswer`, `embed`, `recommend`, `gradeShortAnswer`.

- **MockProvider** — deterministic & offline. Embeddings are hashed bag-of-words, so cosine
  similarity yields *genuine* lexical retrieval for the RAG tutor without any API key.
- **GeminiProvider** — calls Gemini's free tier; **every method falls back to Mock** on missing
  key, network error, or unparseable output. The app never breaks.
- `getAI()` selects the provider from `AI_PROVIDER` / `GEMINI_API_KEY` env at runtime.

## RAG pipeline
1. Material text → `chunkText()` (overlapping word windows).
2. `embed()` each chunk → store vector (JSON) in `Embedding` (lazy: built on first tutor use).
3. Query → embed → `cosine()` rank → top-k chunks → grounded answer with sources.

## Data model (high level)
`User` (role, xp, streak) · `Course → Module → Lesson → Material` · `Enrollment`,
`LessonProgress` · `Assignment/Submission` · `Quiz/Question/QuizAttempt/AttemptAnswer` ·
`Embedding`, `ChatSession/ChatMessage`, `Recommendation`, `PathStep` ·
`Badge/UserBadge/XpEvent` · `ForumThread/ForumPost` · `Certificate`.
Full schema: [`prisma/schema.prisma`](../prisma/schema.prisma).

## Project structure
```
src/
  app/
    (auth)/          login, register, auth Server Actions
    (app)/           authenticated shell + dashboard + feature routes
    page.tsx         marketing landing
  components/
    ui/              design-system primitives (Button, Card, …)
    app-shell/       sidebar, topbar, mobile nav
  lib/
    ai/              provider interface, mock, gemini, rag
    auth.ts          sessions, guards, password hashing
    db.ts            Prisma singleton
    constants.ts     roles, XP economy, level curve
  proxy.ts           edge route protection
prisma/
  schema.prisma      data model
  seed.ts            demo data
```

## Why these choices fit a course project
- **Free & offline-first:** runs on a laptop with no cloud accounts or cost.
- **Realistic engineering:** RBAC, migrations, provider abstraction, graceful degradation.
- **Demo-ready:** seeded data means every screen has content during the review.
