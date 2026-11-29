"use client"
import { ThemeProvider, useTheme } from "next-themes"
import { Moon, Sun, Monitor } from "lucide-react"
import { LayoutGroup, MotionConfig, motion } from "motion/react"
import { useId, useSyncExternalStore } from "react"
import { layoutSpring } from "@/components/motion/tokens"

const subscribe = () => () => {}

export function Providers({ children }: { children: React.ReactNode }) {
  return <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange>
    <MotionConfig reducedMotion="user">{children}</MotionConfig>
  </ThemeProvider>
}

export function ThemeControls() {
  const { theme, setTheme } = useTheme()
  const mounted = useSyncExternalStore(subscribe, () => true, () => false)
  const group = useId()
  return <LayoutGroup id={group}><div className="theme-controls" role="group" aria-label="Appearance">
    {([{ name: "light", Icon: Sun }, { name: "dark", Icon: Moon }, { name: "system", Icon: Monitor }]).map(({name, Icon}) =>
      <button type="button" key={name} aria-label={name + " theme"} aria-pressed={mounted ? theme === name : undefined} onClick={() => setTheme(name)}>
        {mounted && theme === name && <motion.span className="appearance-indicator" layoutId="appearance" transition={layoutSpring} />}
        <Icon size={17} />
      </button>
    )}
  </div></LayoutGroup>
}
