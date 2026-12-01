process.env.NEXT_TELEMETRY_DISABLED = "1";

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

/** @type {import('next').NextConfig} */
const nextConfig = {
  agentRules: false,
  experimental: {
    // Reminders stay on the security policy (Next 16.4.5+ patches).
    agentUpgrade: "security",
    serverActions: { bodySizeLimit: "8mb" },
  },
  // Both must match (Next 16). The parent checkout is the root so
  // `jd-skill-gap.mjs` / `skill-extract.mjs` resolve during the build.
  // Vercel: set Root Directory to marketplace/ AND include files outside it.
  turbopack: { root: repoRoot },
  outputFileTracingRoot: repoRoot,
  outputFileTracingIncludes: {
    "*": [
      "../jd-skill-gap.mjs",
      "../skill-extract.mjs",
      "../path-resolver.mjs",
      "../lib/is-main-module.mjs",
      "../lib/cv-markdown.mjs",
    ],
  },
  serverExternalPackages: ["pdf-parse", "mammoth", "pdfjs-dist"],
  ...(process.env.BUILD_DIST ? { distDir: process.env.BUILD_DIST } : {}),
};

export default nextConfig;
