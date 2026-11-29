import Image from "next/image"
import Link from "next/link"
import { ArrowDown, ArrowUpRight, Menu } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { DefenceImage } from "@/components/defence"
import { ProductShowcase } from "./showcase"
import { FlightProductReveal, FlightSequence } from "./flight-sequence"

export function FlightLanding({ signedIn = false, cut = false }: { signedIn?: boolean; cut?: boolean }) {
  const action = <Link className="flight-action" href={signedIn ? "/dashboard" : "/login?view=register"}>{signedIn ? "Open dashboard" : "Get started"}<ArrowUpRight size={17} /></Link>
  return <main className="flight-site" data-cut={cut || undefined}>
    <a className="landing-skip" href="#flight-opening">Skip to content</a>
    <header className="flight-nav">
      <Link href="/" aria-label="Shourya home"><Logo /></Link>
      <nav aria-label="Explore"><a href="#mission">Examinations</a><a href="#product">Workspace</a></nav>
      <div>{!signedIn && <Link href="/login">Sign in</Link>}{action}<details className="flight-menu"><summary aria-label="Product menu"><Menu size={19} /></summary><nav aria-label="Mobile product navigation"><a href="#mission">Examinations</a><a href="#product">Workspace</a></nav></details></div>
    </header>
    {cut ? <section className="flight-cut" id="flight-opening">
      <Image src="/images/defence/flight-horizon.webp" alt="" fill priority />
      <div><p className="flight-kicker">AFCAT / CDS preparation</p><h1>The work<br />before takeoff.</h1><p>Plan your study, complete your targets and follow your progress.</p>{action}</div>
      <figure><DefenceImage photo="cloudArtwork" sizes="55vw" /><figcaption>Rafale-inspired formation · generated artwork</figcaption></figure>
    </section> : <FlightSequence action={action} />}
    <section className="flight-mission" id="mission">
      <div className="flight-mission-intro"><p className="flight-kicker">The examinations</p><h2>Choose your mission.</h2></div>
      <figure className="flight-afcat"><DefenceImage photo="cloudArtwork" sizes="(max-width: 700px) 100vw, 65vw" /><figcaption><strong>AFCAT</strong><span>Indian Air Force officer preparation</span></figcaption></figure>
      <figure className="flight-cds"><DefenceImage photo="cds22" sizes="(max-width: 700px) 100vw, 35vw" /><figcaption><strong>CDS</strong><span>Combined Defence Services preparation</span></figcaption></figure>
    </section>
    <section className="flight-product" id="product">
      <p className="flight-kicker">The workspace</p><h2>A plan you can see through.</h2>
      <FlightProductReveal><ProductShowcase /></FlightProductReveal>
    </section>
    <section className="flight-brief">
      <div><p className="flight-kicker">The routine</p><h2>Every day counts.</h2></div>
      <ol><li><h3>Choose what to study</h3><p>Pick a chapter from your AFCAT or CDS syllabus.</p></li><li><h3>Complete today’s targets</h3><p>Open your resources and check off the activities you finish.</p></li><li><h3>Review your preparation</h3><p>Check estimated marks coverage, mock scores and your study calendar.</p></li></ol>
    </section>
    <section className="flight-close">
      <Image src="/images/defence/flight-horizon.webp" alt="" fill sizes="100vw" />
      <div><Logo markOnly /><h2>Built by discipline.</h2>{action}</div>
    </section>
    <footer className="flight-footer"><Link href="/" aria-label="Shourya home"><Logo /></Link><p>Shourya is an independent preparation tool with no official affiliation with the Indian Armed Forces.</p><Link href="/credits">Image credits</Link><a href="#flight-opening" aria-label="Back to opening"><ArrowDown className="flight-up" size={19} /></a></footer>
  </main>
}
