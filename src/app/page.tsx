import { currentAccount } from "@/lib/auth/guards"
import { FlightLanding } from "@/components/landing/flight"

export const metadata = { title: "Shourya — Built by discipline.", description: "Plan your AFCAT and CDS preparation, complete daily targets, and see your progress.", robots: { index: true, follow: true } }

export default async function Home() {
  return <FlightLanding signedIn={Boolean(await currentAccount())} />
}
