import type { NextConfig } from "next";

// Let next/image optimize only this project's public Storage objects.
// Unset configuration allows no remote host.
const supabaseUrl = process.env.SUPABASE_URL?.trim();

const nextConfig: NextConfig = {
  // Lets a phone on the local network load the dev server; without it the dev
  // server blocks its scripts, so client components never hydrate.
  allowedDevOrigins: ["192.168.*.*"],
  images: {
    remotePatterns: supabaseUrl
      ? [new URL("/storage/v1/object/public/**", supabaseUrl)]
      : [],
  },
};

export default nextConfig;
