import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { Providers } from "@/components/ui/theme"
import "./globals.css"
import "./editorial.css"
import "./preparation.css"
import "./performance.css"
import "./phase31.css"
import "./phase32.css"
import "./phase33.css"
import "./phase34.css"

export const metadata: Metadata = {
  title: { default: "Shourya Â· Built by discipline", template: "%s | Shourya" },
  description: "A personal workspace for AFCAT and CDS preparation.",
  robots: { index: false, follow: false },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><body className={GeistSans.variable}><Providers>{children}</Providers></body></html>
}
