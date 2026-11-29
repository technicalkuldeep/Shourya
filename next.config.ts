import type { NextConfig } from "next"
const config: NextConfig = {
  images: { qualities: [75, 90] },
  serverExternalPackages: ["@node-rs/argon2"],
  async headers() {
    const headers = [
      { key: "Cache-Control", value: "private, no-store, max-age=0" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "") + "; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'" },
    ]
    return ["/dashboard/applications/:path*", "/api/private-applications/:path*"].map(source => ({ source, headers }))
  },
  poweredByHeader: false,
  devIndicators: false,
  agentRules: false,
  distDir: process.env.SHOURYA_BUILD_DIR || ".next",
  typescript: { tsconfigPath: process.env.SHOURYA_TSCONFIG || "tsconfig.json" },
}
export default config
