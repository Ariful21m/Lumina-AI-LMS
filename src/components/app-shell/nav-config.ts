import type { Role } from "@/lib/constants";

export type NavItem = { label: string; href: string; icon: string };

// Icon names map to lucide-react exports (resolved in the Sidebar).
const COMMON: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "LayoutDashboard" },
  { label: "Courses", href: "/courses", icon: "BookOpen" },
];

const STUDENT: NavItem[] = [
  { label: "AI Tutor", href: "/tutor", icon: "MessagesSquare" },
  { label: "Learning Path", href: "/path", icon: "Route" },
  { label: "Leaderboard", href: "/leaderboard", icon: "Trophy" },
  { label: "Certificates", href: "/certificates", icon: "Award" },
];

const INSTRUCTOR: NavItem[] = [
  { label: "AI Tutor", href: "/tutor", icon: "MessagesSquare" },
  { label: "Analytics", href: "/instructor/analytics", icon: "BarChart3" },
];

const ADMIN: NavItem[] = [
  { label: "Admin", href: "/admin", icon: "ShieldCheck" },
  { label: "Analytics", href: "/instructor/analytics", icon: "BarChart3" },
];

export function navForRole(role: Role): NavItem[] {
  const extra = role === "ADMIN" ? ADMIN : role === "INSTRUCTOR" ? INSTRUCTOR : STUDENT;
  return [...COMMON, ...extra, { label: "Profile", href: "/profile", icon: "User" }];
}
