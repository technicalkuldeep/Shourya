"use client"
import Link from "next/link"
import { Logo } from "@/components/brand/logo"
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="standalone workspace-state"><Logo /><h1>Workspace unavailable</h1><p>Shourya couldn’t load this page. If your connection was interrupted, try again.</p><button className="primary-button" onClick={reset}>Try again</button> <Link className="text-link" href="/login">Sign in</Link></main>
}
