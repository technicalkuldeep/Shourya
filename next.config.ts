import type { NextConfig } from "next"
const config: NextConfig = {
  images: { qualities: [75, 90] },
  serverExternalPackages: ["@node-rs/argon2"],
  poweredByHeader: false,
  devIndicators: false,
  agentRules: false,
  distDir: process.env.SHOURYA_BUILD_DIR || ".next",
  typescript: { tsconfigPath: process.env.SHOURYA_TSCONFIG || "tsconfig.json" },
}
export default config
