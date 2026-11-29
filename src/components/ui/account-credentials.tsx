"use client"

import { useActionState } from "react"
import { saveAccountCredentials } from "@/app/dashboard/settings/credentials"

export function AccountCredentialsForm({ username, hasPassword }: { username?: string; hasPassword: boolean }) {
  const [message, submit, pending] = useActionState((_previous: string, form: FormData) => saveAccountCredentials(form), "")
  return <form action={submit} className="prep-form account-credentials">
    <label>Username<input name="username" autoComplete="username" minLength={3} maxLength={30} defaultValue={username} required /></label>
    {hasPassword && <label>Current password<input name="currentPassword" type="password" autoComplete="current-password" maxLength={256} required /></label>}
    <label>{hasPassword ? "New password" : "Set password"}<input name="password" type="password" autoComplete="new-password" minLength={15} maxLength={256} /></label>
    <label>Confirm password<input name="confirmation" type="password" autoComplete="new-password" maxLength={256} /></label>
    <button className="primary-button compact-control" disabled={pending}>Save sign-in settings</button>
    {message && <p role="status">{message}</p>}
  </form>
}
