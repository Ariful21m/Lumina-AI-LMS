/**
 * One-click demo sign-in (/demo/login?as=student|instructor|admin).
 * Always on in development. In production it is off unless ENABLE_DEMO_LOGIN=true,
 * which the public portfolio deployment sets so visitors can explore every role.
 */
export function demoLoginEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ENABLE_DEMO_LOGIN === "true";
}
