import Link from "next/link"
import { Logo } from "@/components/brand/logo"

export default function NotFound() {
  return <main className="standalone workspace-state">
    <Logo />
    <h1>Page unavailable</h1>
    <p>This page may have moved or require a different account.</p>
    <Link className="text-link" href="/">Return to your workspace</Link>
  </main>
}
