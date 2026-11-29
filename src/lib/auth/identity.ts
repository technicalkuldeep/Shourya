import { z } from "zod"

const googleProfile = z.object({
  sub: z.string().min(1),
  email: z.email().transform(value => value.toLowerCase()),
  email_verified: z.literal(true),
  name: z.string().optional(),
  picture: z.url().optional(),
})

export function resolveGoogleIdentity(profile: unknown, adminEmail: string) {
  const result = googleProfile.safeParse(profile)
  if (!result.success) return null
  const { sub, email, name, picture } = result.data
  return {
    googleId: sub,
    email,
    name: name?.trim() || email,
    image: picture ?? "",
    role: email === adminEmail ? "ADMIN" as const : "USER" as const,
  }
}
