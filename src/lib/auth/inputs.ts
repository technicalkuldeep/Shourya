import { z } from "zod"

export const emailInput = z.string().trim().toLowerCase().max(254).pipe(z.email())
export const usernameInput = z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9._-]{2,29}$/)
export const passwordInput = z.string().max(256).refine(value => [...value].length >= 6)
const passwords = { password: passwordInput, confirmation: z.string().max(256) }

export const registrationInput = z.object({
  name: z.string().trim().min(2).max(100),
  username: usernameInput,
  email: emailInput,
  ...passwords,
}).refine(input => input.password === input.confirmation)

export const resetInput = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/), ...passwords })
  .refine(input => input.password === input.confirmation)
export const adminResetInput = z.object({ challenge: z.string().uuid(), code: z.string().trim().regex(/^\d{6}$/), ...passwords })
  .refine(input => input.password === input.confirmation)

export const passwordLoginInput = z.object({
  identifier: z.string().trim().toLowerCase().min(1).max(254),
  password: z.string().min(1).max(256),
})

export const challengeIdInput = z.string().uuid()
export const otpInput = z.string().trim().regex(/^\d{6}$/)
export const accountCredentialInput = z.object({
  username: usernameInput,
  currentPassword: z.string().max(256).default(""),
  password: z.union([z.literal(""), passwordInput]).default(""),
  confirmation: z.string().max(256).default(""),
}).refine(values => values.password === values.confirmation)
