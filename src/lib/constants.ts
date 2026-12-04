// Centralized enums-as-constants (SQLite has no native enums).

export const ROLES = ["STUDENT", "INSTRUCTOR", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const MATERIAL_TYPES = ["VIDEO", "PDF", "DOC", "NOTE", "LINK"] as const;
export type MaterialType = (typeof MATERIAL_TYPES)[number];

export const QUESTION_TYPES = ["MCQ", "TRUE_FALSE", "SHORT"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const COURSE_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;
export type CourseLevel = (typeof COURSE_LEVELS)[number];

export const ENROLLMENT_POLICIES = ["OPEN", "CODE"] as const;
export type EnrollmentPolicy = (typeof ENROLLMENT_POLICIES)[number];

// Course moderation lifecycle.
export const REVIEW_STATUSES = ["DRAFT", "PENDING", "APPROVED", "REJECTED"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const REVIEW_LABEL: Record<ReviewStatus, string> = {
  DRAFT: "Draft",
  PENDING: "Pending review",
  APPROVED: "Approved",
  REJECTED: "Changes requested",
};

// Badge audiences — who a badge is meant for.
export const BADGE_AUDIENCES = ["STUDENT", "INSTRUCTOR", "ALL"] as const;
export type BadgeAudience = (typeof BADGE_AUDIENCES)[number];

export const PATH_STATUS = ["LOCKED", "CURRENT", "DONE"] as const;
export type PathStatus = (typeof PATH_STATUS)[number];

// XP awarded for various actions — the gamification economy.
export const XP = {
  LESSON_COMPLETE: 20,
  QUIZ_PASS: 50,
  QUIZ_PERFECT: 80,
  ASSIGNMENT_SUBMIT: 30,
  FORUM_POST: 10,
  DAILY_STREAK: 15,
  COURSE_COMPLETE: 200,
} as const;

// Level curve: XP needed grows each level.
export function levelFromXp(xp: number): { level: number; into: number; needed: number; pct: number } {
  let level = 1;
  let remaining = xp;
  let needed = 100;
  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = Math.round(needed * 1.35);
  }
  return { level, into: remaining, needed, pct: Math.round((remaining / needed) * 100) };
}

export const APP_NAME = "Lumina";
export const APP_TAGLINE = "AI Learning Management System";
