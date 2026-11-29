import Link from "next/link"
import { ArrowDown, ArrowRight, CalendarDays, ChartNoAxesCombined, ListChecks } from "lucide-react"
import { currentAccount } from "@/lib/auth/guards"
import { Logo } from "@/components/brand/logo"
import { ThemeControls } from "@/components/ui/theme"
import { DefenceImage } from "@/components/defence"
import { PreparationOverview } from "@/components/performance/overview"
import { LandingEntrance } from "@/components/performance/landing-motion"

export const metadata = { title: "Shourya — Built by discipline.", robots: { index: true, follow: true }, description: "A preparation workspace for AFCAT and CDS. Plan the work, keep your rhythm, and see your progress." }

export default async function Home() {
  const account = await currentAccount()
  const start = account ? "/dashboard" : "/login?view=register"
  const action = account ? "Open dashboard" : "Get started"
  return <main className="shourya-landing">
    <a className="landing-skip" href="#landing-content">Skip to content</a>
    <header className="landing-nav"><Link href="/" className="landing-brand" aria-label="Shourya home"><Logo /></Link>
      <nav aria-label="Product navigation"><a href="#product">Product</a><a href="#how-it-works">How it works</a></nav>
      <div className="landing-actions"><ThemeControls />{!account && <Link className="landing-signin" href="/login">Sign in</Link>}<Link href={start} className="landing-cta">{action}<ArrowRight size={15} /></Link></div>
    </header>
    <section id="landing-content" className="landing-hero">
      <DefenceImage photo="rafale" sizes="100vw" priority />
      <div className="landing-hero-inner">
        <LandingEntrance className="landing-hero-copy">
          <p className="landing-kicker">AFCAT &amp; CDS preparation</p>
          <h1>Discipline today.<br />Distinction tomorrow.</h1>
          <p>One workspace to plan your targets, track your preparation and build consistency.</p>
          <div className="landing-hero-actions"><Link href={start} className="landing-cta">{action}<ArrowRight size={17} /></Link><a href="#product">Explore Shourya <ArrowDown size={16} /></a></div>
        </LandingEntrance>
        <small className="landing-photo-caption">Dassault Rafale · France, 2021</small>
      </div>
    </section>
    <section className="landing-showcase" id="product">
      <header><p className="landing-kicker">The preparation workspace</p><h2>Know what to study.<br />See how far you’ve come.</h2></header>
      <LandingEntrance viewport className="landing-product-frame">
        <div className="landing-browser"><span /><span /><span /><strong>shourya. / overview</strong></div>
        <PreparationOverview illustrative />
      </LandingEntrance>
    </section>
    <section className="landing-features" aria-label="Preparation features">
      <article><ListChecks size={24} /><h2>Give every study session a purpose.</h2><p>Build a daily plan from your AFCAT or CDS syllabus. Open the right resources and check off each activity as you go.</p></article>
      <article><ChartNoAxesCombined size={24} /><h3>Read your progress.</h3><p>See completed chapters, estimated marks covered and the areas that still need work.</p></article>
      <article><CalendarDays size={24} /><h3>Keep a record of the work.</h3><p>Review your preparation calendar and compare results from the mock tests you already take.</p></article>
    </section>
    <section id="how-it-works" className="landing-steps"><h2>A simple preparation routine.</h2><ol>
      <li><strong>Choose what to study</strong><p>Pick your exam, subject and chapter.</p></li>
      <li><strong>Complete your daily targets</strong><p>Work through your study activities.</p></li>
      <li><strong>See your progress</strong><p>Review what you’ve covered and where to focus next.</p></li>
    </ol></section>
    <section className="landing-close"><Logo markOnly /><h2>Built by discipline.</h2><Link className="landing-cta" href={start}>{action}<ArrowRight size={16} /></Link></section>
    <footer className="landing-footer"><Link href="/"><Logo /></Link><p>Shourya is an independent preparation tool and has no official affiliation with the Indian Armed Forces.</p><Link href="/credits">Image credits</Link><Link href="/login">Sign in</Link></footer>
  </main>
}


