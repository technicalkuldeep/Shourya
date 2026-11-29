"use client"
import { useFormStatus } from "react-dom"

export function GoogleButton() {
  const { pending } = useFormStatus()
  return <button className="google-button" disabled={pending} aria-busy={pending}>
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#4285f4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.8-3.5 6.1-8.7 6.1-14.9Z"/>
      <path fill="#34a853" d="M24 44c5.5 0 10.1-1.8 13.5-4.6l-6.6-5a12.3 12.3 0 0 1-18.3-6.5H5.8v5.2A20 20 0 0 0 24 44Z"/>
      <path fill="#fbbc05" d="M12.6 27.9a12 12 0 0 1 0-7.8v-5.2H5.8a20 20 0 0 0 0 18.2Z"/>
      <path fill="#ea4335" d="M24 11.9c3 0 5.6 1 7.7 3l5.8-5.8A19.3 19.3 0 0 0 24 4 20 20 0 0 0 5.8 14.9l6.8 5.2A12 12 0 0 1 24 11.9Z"/>
    </svg>
    {pending ? "Opening Google…" : "Continue with Google"}
  </button>
}
