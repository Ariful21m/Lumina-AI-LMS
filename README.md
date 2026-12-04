# Lumina — AI-Based Learning Management System

An AI-powered LMS that goes beyond hosting content: a **RAG tutor** that answers from the course's own materials, **adaptive learning paths**, **AI-generated quiz questions**, **gamification** and **analytics**, for students, instructors and admins.

Built for **CSC 470 Software Engineering** (BSc CSE, IUBAT) using the **Agile** process model.

**Live demo:** https://lumina-ai-lms.vercel.app  
Click **Student**, **Instructor** or **Admin** on the login page to explore instantly, or sign in with `student@lumina.edu` / `password123`.

> **Team *We Are Valorant*:** Wafial Hasnat Laisa · **Ariful Islam** · Md. Taifur Hossain

<!-- Add screenshots to docs/screenshots/ and uncomment:
![Student dashboard](docs/screenshots/dashboard.png)
-->

## Features

| Area | What it does |
|---|---|
| **Roles and auth** | Student, Instructor and Admin roles; JWT sessions in HTTP-only cookies (`jose`), bcrypt password hashing, route protection in the Next.js proxy (middleware) |
| **Courses** | Instructors create courses with modules, lessons and materials (notes, links, video, PDF); open or code-based enrolment; admin review and approval |
| **RAG tutor** | Chat tutor grounded in the course's lessons and materials, with cited sources. Embeddings are built per course and rebuilt when materials change |
| **AI assistance** | Generate quiz questions from lesson content; personalised next-step recommendations |
| **Assessments** | Quizzes with auto-grading and result review, assignments with submissions and feedback |
| **Adaptive learning path** | Flags weak topics from quiz mistakes and gives AI recommendations for what to study next |
| **Gamification** | XP, levels, streaks, badges and a leaderboard (students can opt out) |
| **Analytics** | Instructor analytics (progress, scores, students below 30% progress flagged as at risk) and an admin overview |
| **Community** | Course discussion forums, notifications and printable completion certificates |

**AI provider switch:** the app works **fully offline** with a built-in mock AI, and switches to **Google Gemini** (free tier) when `GEMINI_API_KEY` is set. No code changes needed.

## Tech stack

Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Tailwind CSS v4 · Prisma ORM · SQLite (local) / PostgreSQL (production) · Google Gemini API · Recharts · Zod · Vercel

## Architecture

```
Browser ──> Next.js App Router (server components + server actions)
              │
              ├── lib/auth          JWT session cookies, role checks
              ├── lib/ai            AIProvider interface ──> MockProvider | GeminiProvider
              │     └── rag.ts      chunk → embed → cosine search → grounded answer + sources
              ├── lib/gamification  XP, levels, badges, streaks
              └── Prisma ORM ─────> SQLite (dev) / PostgreSQL on Neon (prod)
```

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run locally

Requirements: Node.js 20.9 or newer.

```bash
git clone https://github.com/Ariful21m/lumina-ai-lms.git
cd lumina-ai-lms
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run db:reset            # creates the SQLite database and seeds demo data
npm run dev                 # http://localhost:3000
```

Demo accounts (password `password123`): `student@lumina.edu`, `instructor@lumina.edu`, `admin@lumina.edu`.

To see all three roles side by side, run `npm run demo` (see [docs/DEMO.md](docs/DEMO.md)). For a full step-by-step setup, see [docs/LOCAL-SETUP.md](docs/LOCAL-SETUP.md).

### Optional: real AI (free)
1. Create a key at https://aistudio.google.com/apikey
2. Set `GEMINI_API_KEY="your-key"` in `.env`
3. Restart `npm run dev`. The sidebar shows **Gemini AI live**

## Deploy (Vercel + Neon, free)

Local development uses SQLite. Production needs a hosted database, because serverless file systems are read-only. The `vercel-build` script handles the switch:

1. Create a free PostgreSQL database at [neon.tech](https://neon.tech) and copy its connection string.
2. Import this repository in [Vercel](https://vercel.com/new) and add these environment variables:
   - `DATABASE_URL`: the Neon connection string
   - `AUTH_SECRET`: a long random string
   - `ENABLE_DEMO_LOGIN`: `true` (shows the one-click role buttons)
   - `GEMINI_API_KEY`: optional
3. Deploy. The build generates a PostgreSQL schema from `prisma/schema.prisma`, applies it, seeds demo data on the first deploy only, and builds the app.

File uploads are disabled on serverless hosting; materials can still be added as links or notes.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run demo` | Dev server plus three role tabs |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run db:reset` | Reset and reseed the local database |
| `npm run db:studio` | Open Prisma Studio |

## Agile documentation

Product vision, personas, backlog (epics, user stories, acceptance criteria), sprint plan and architecture are in [`docs/`](docs/README.md). See [SPRINTS.md](docs/SPRINTS.md) for how it was delivered incrementally.

## License

MIT
