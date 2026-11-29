import next from "eslint-config-next/core-web-vitals"
import typescript from "eslint-config-next/typescript"
const config = [...next, ...typescript, { ignores: [".next/**", ".next-build/**", ".next-phase2-fixture/**", "next-env.d.ts", "visual-review/**"] }]
export default config
