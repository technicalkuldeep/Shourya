import Link from "next/link"
import { redirect } from "next/navigation"
import { Mail, ArrowUpRight } from "lucide-react"
import { googleLogin } from "@/app/actions"
import { GoogleButton } from "@/components/auth/google-button"
import { AuthForms, type AuthView } from "@/components/auth/auth-forms"
import { Logo } from "@/components/brand/logo"
import { DefenceImage } from "@/components/defence"
import { ThemeControls } from "@/components/ui/theme"
import { currentAccount } from "@/lib/auth/guards"
import { emailConfiguration } from "@/lib/auth/email"
import "./access.css"

export const metadata = { title: "Sign in", referrer: "no-referrer" }
const views = new Set(["register", "email", "forgot", "reset", "verify"])

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; view?: string; retry?: string }> }) {
  const { error, view: selected, retry } = await searchParams
  const view = selected && views.has(selected) ? selected as AuthView : "password"
  if (!error && view !== "reset" && await currentAccount()) redirect("/dashboard")
  const emailEnabled = Boolean(emailConfiguration())
  const restart = retry === "1" ? "1" : "2"

  return <main className="access-layout">
    <div className="access-workspace">
      <header className="access-masthead"><Link href="/login" aria-label="Shourya sign in"><Logo /></Link><ThemeControls /></header>
      <div className="access-panel">
        {error && <p className="access-feedback access-error" role="alert">{error === "AccessDenied" ? "Google sign-in was declined. You can try again." : "We couldn’t complete sign-in. Please try again."}</p>}
        <AuthForms key={view + restart} view={view} emailEnabled={emailEnabled} restart={restart} />
        {view === "password" && <>
          <div className="access-divider"><span>or</span></div>
          <form action={googleLogin}><GoogleButton /></form>
          {emailEnabled && <Link className="access-provider" href="/login?view=email"><Mail size={17} /> Use an email code</Link>}
          <p className="access-create">New to Shourya? <Link href="/login?view=register">Create an account</Link></p>
        </>}
      </div>
      <footer className="access-footer">
        {process.env.NODE_ENV === "development" && <Link href="/preview">Development preview <ArrowUpRight size={14} /></Link>}
        <Link href="/credits">Image credits</Link>
      </footer>
    </div>
    <figure className="access-aviation">
      <DefenceImage photo="rafale" sizes="(max-width: 900px) 100vw, max(57vw, 148svh)" priority />
      <figcaption>
        <strong>Built by<br /> discipline.</strong>
        <span>Dassault Rafale · France, 2021</span>
      </figcaption>
    </figure>
  </main>
}
