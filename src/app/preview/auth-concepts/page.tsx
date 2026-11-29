import Image from "next/image"
import { notFound } from "next/navigation"
import { Logo } from "@/components/brand/logo"
import { ThemeControls } from "@/components/ui/theme"
import "./concepts.css"

export default async function Concepts({ searchParams }: { searchParams: Promise<{ design?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound()
  const { design } = await searchParams
  const variant = design === "a" || design === "c" ? design : "b"
  return <main className={"auth-concept concept-" + variant}>
    <header><Logo /><ThemeControls /></header>
    <figure><Image src="/images/defence/formation.jpg" alt="Aircraft flying in formation" fill sizes="100vw" /><figcaption>Built by discipline.</figcaption></figure>
    <section><p className="concept-note">Design concept {variant.toUpperCase()}</p><h1>Sign in to Shourya</h1><label>Username or email<input disabled /></label><label>Password<input type="password" disabled /></label><button disabled>Sign in</button><p>Continue with Google</p></section>
  </main>
}
