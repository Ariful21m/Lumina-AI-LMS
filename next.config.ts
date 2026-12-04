import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The three-actor live demo serves each role on its own host
  // (student.localhost / instructor.localhost / admin.localhost) so they keep
  // independent sessions. Allow those dev origins to load assets without warnings.
  allowedDevOrigins: ["localhost", "127.0.0.1", "*.localhost"],
};

export default nextConfig;
