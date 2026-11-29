import "server-only"
import { validateEnvironment } from "./validation/env"
export const env = () => validateEnvironment(process.env)
