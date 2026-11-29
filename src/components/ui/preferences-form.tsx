"use client"
import { useTheme } from "next-themes"
import { useActionState, useEffect, useRef } from "react"
import { savePreferences } from "@/app/actions"

export function PreferencesForm({ preferences }: { preferences: { theme: string; timezone: string } }) {
  const { setTheme } = useTheme()
  const [status, action, pending] = useActionState(savePreferences, "")
  const selectedTheme = useRef(preferences.theme)
  useEffect(() => {
    if (status === "Preferences saved.") setTheme(selectedTheme.current)
  }, [setTheme, status, pending])
  const zones = Intl.supportedValuesOf("timeZone")
  return <form className="preference-form" action={action}>
    <label>Appearance<select name="theme" defaultValue={preferences.theme} onChange={event => { selectedTheme.current = event.target.value }}>
      <option value="system">System preference</option><option value="light">Light</option><option value="dark">Dark</option>
    </select></label>
    <label>Timezone<select name="timezone" defaultValue={preferences.timezone}>
      {[...new Set(["Asia/Kolkata", "UTC", preferences.timezone, ...zones])].map(zone => <option key={zone}>{zone}</option>)}
    </select></label>
    <div><button className="primary-button" disabled={pending}>{pending ? "Saving…" : "Save preferences"}</button><p role="status">{pending ? "" : status}</p></div>
  </form>
}
