import Link from "next/link"
import { ArrowDownRight, ArrowUpRight, Menu } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { ThemeControls } from "@/components/ui/theme"
import { DefenceImage } from "@/components/defence"
import { LandingEntrance } from "@/components/performance/landing-motion"
import { ProductShowcase } from "./showcase"

const sections = [["product", "Product"], ["features", "Features"], ["how-it-works", "How it works"]]

export function LandingPage({ signedIn = false, concept = "productivity" }: { signedIn?: boolean; concept?: "editorial" | "showcase" | "productivity" }) {
  const destination = signedIn ? "/dashboard" : "/login?view=register"
  const action = signedIn ? "Open dashboard" : "Get started"
  const links = sections.map(([id, title]) => <a href={"#" + id} key={id}>{title}</a>)
  const cta = <Link className="field-cta" href={destination}>{action}<ArrowUpRight size={16} /></Link>
  return <main className="field-site" data-landing-concept={concept}>
    <a className="landing-skip" href="#landing-content">Skip to content</a>
    <header className="field-header"><div className="field-wrap field-nav">
      <Link href="/" aria-label="Shourya home"><Logo /></Link>
      <nav aria-label="Product navigation">{links}</nav>
      <div className="field-header-actions"><ThemeControls />{!signedIn && <Link href="/login">Sign in</Link>}{cta}
        <details className="field-mobile-menu"><summary aria-label="Product menu"><Menu size={19} /></summary><nav aria-label="Mobile product navigation">{links}</nav></details>
      </div>
    </div></header>
    <section className="field-wrap field-hero" id="landing-content">
      <LandingEntrance className="field-hero-type">
        <p className="field-kicker">AFCAT / CDS preparation</p>
        <h1>{concept === "editorial" ? <>Built for the<br />journey ahead.</> : concept === "showcase" ? <>Your ambition,{" "}<br />organized.</> : <>Make today<br /><em>count.</em></>}</h1>
        <p>Plan your study. Finish today’s targets. See your AFCAT and CDS preparation take shape.</p>
        <div className="field-hero-actions">{cta}<a href="#product">Explore the workspace <ArrowDownRight size={16} /></a></div>
      </LandingEntrance>
      {concept === "showcase" ? <div className="field-hero-demo"><ProductShowcase /></div> : <figure className="field-hero-photo">
        <DefenceImage photo={concept === "editorial" ? "rafale" : "cloudArtwork"} sizes="(max-width: 760px) 100vw, 55vw" priority />
        <figcaption>{concept === "editorial" ? "Dassault Rafale · France" : "Rafale-inspired formation · Generated artwork"}</figcaption>
      </figure>}
    </section>
    <section className="field-wrap field-showcase" id="product">
      <header className="field-section-title"><p className="field-kicker">The workspace</p><h2>From a study plan<br />to a record of progress.</h2></header>
      <LandingEntrance viewport><ProductShowcase /></LandingEntrance>
    </section>
    <section className="field-features" id="features"><div className="field-wrap field-feature-inner">
      <figure><DefenceImage photo="cds22" sizes="(max-width: 760px) 100vw, 45vw" /><figcaption>Chetwode Building · Indian Military Academy</figcaption></figure>
      <div><p className="field-kicker">Prepare with intent</p><h2>See what the work adds up to.</h2>
        <dl><div><dt>Choose the right work</dt><dd>Set targets from your AFCAT or CDS syllabus and pick up the resources you need.</dd></div><div><dt>Make progress visible</dt><dd>Follow chapter completion, exam countdowns and estimated marks covered.</dd></div><div><dt>Review your performance</dt><dd>Compare mock scores and see your preparation rhythm in Study History.</dd></div></dl>
      </div>
    </div></section>
    <section className="field-wrap field-routine" id="how-it-works"><h2>One day at a time.</h2><ol>
      <li><strong>Choose what to study</strong><p>Start with your exam, then select a subject and chapter.</p></li>
      <li><strong>Finish your daily targets</strong><p>Complete activities and use the learning links beside them.</p></li>
      <li><strong>Track preparation progress</strong><p>Review the chapters and activities you’ve completed.</p></li>
    </ol></section>
    <section className="field-close"><div className="field-wrap"><Logo markOnly /><h2>Built by discipline.</h2>{cta}</div></section>
    <footer className="field-wrap field-footer"><Link href="/"><Logo /></Link><p>Shourya is an independent preparation tool with no official affiliation with the Indian Armed Forces.</p><nav aria-label="Footer navigation"><Link href="/credits">Image credits</Link><Link href="/login">Sign in</Link></nav></footer>
  </main>
}


