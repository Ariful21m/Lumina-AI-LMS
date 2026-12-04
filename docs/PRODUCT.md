# Product Vision & Scope

## Vision statement

> For **students and instructors** who find traditional LMS platforms generic and passive,
> **Lumina** is an **AI-based learning management system** that personalizes learning with a
> tutor grounded in each course's own materials, learning paths that adapt to performance, and
> gamified progress — unlike conventional systems that only host content and collect submissions.

## Goals (from the project proposal)

1. A centralized platform for students and instructors to manage academic activities.
2. An interactive, personalized learning environment.
3. Resource recommendations based on student performance.
4. Efficient course, assignment, quiz, and progress management for instructors.
5. Performance analysis that surfaces learning difficulties.
6. Automation of academic tasks (grading assistance, feedback, question generation).
7. Better student–instructor communication.

## Personas

### 1. Sadia — First-year student
- **Needs:** to know *what to study next*, fast feedback, motivation to stay consistent.
- **Frustrations:** generic material dumps; no idea where she's weak.
- **Lumina helps:** adaptive path, AI tutor, instant quiz feedback, XP/streaks.

### 2. Avijit — Instructor / lecturer
- **Needs:** to create courses quickly, set quizzes, see who is struggling.
- **Frustrations:** manual grading and question-writing eat time.
- **Lumina helps:** AI question generation, auto-grading, analytics on at-risk students.

### 3. Rashid — Administrator
- **Needs:** oversight of users, courses, and platform health.
- **Lumina helps:** admin panel, role management, platform-wide metrics.

## In scope (MVP across sprints)
Accounts & RBAC · course/material management · enrollment · assignments · quizzes ·
auto-grading · AI question generation · RAG tutor · recommendations · adaptive paths ·
progress tracking · gamification · analytics · discussion forum · certificates.

## Out of scope (this iteration)
Live video conferencing · payment/billing · native mobile apps · third-party SSO ·
proctored exams · multi-tenant org management.

## Success metrics
- A student can enroll → learn → be quizzed → get AI feedback → see progress, end to end.
- Instructor can generate a quiz from materials in < 1 minute.
- Runs **fully free**: offline mock AI by default, optional free Gemini key for live AI.
