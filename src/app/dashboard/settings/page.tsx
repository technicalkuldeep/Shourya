import { User } from "@/models/user"
import { AccountCredentialsForm } from "@/components/ui/account-credentials"
import { verifyGoogleForCredentials } from "./credentials"
import Link from "next/link"
import { logout } from "@/app/actions"
import { Logo } from "@/components/brand/logo"
import { PreferencesForm } from "@/components/ui/preferences-form"
import { isAdministrator, requireAccount } from "@/lib/auth/guards"

export const metadata = { title: "Settings" }

export default async function SettingsPage() {
  const account = await requireAccount()
  const hasPassword = Boolean(await User.exists({ _id: account._id, passwordHash: { $type: "string" } }))
  const google = account.authMethod !== "password" && Boolean(account.googleId && !account.googleId.startsWith("local:"))
  return <div className="settings">
    <header className="page-heading"><h1>Settings</h1><p>Manage your account and workspace preferences.</p></header>
    <div className="settings-grid">
      <section className="surface settings-section settings-profile"><h2>Account &amp; Security</h2>
        <div className="account-details"><span className="avatar">{account.name.slice(0, 1)}</span><div><strong>{account.name}</strong><p>{account.email}</p></div></div>
        {isAdministrator(account) && <Link href="/admin" className="text-link">Open administrator workspace</Link>}
        <p>Username: {account.username ?? "Not set"}. Google sign-in: {google ? "Connected" : "Not connected"}.</p>
        {!hasPassword && google && <form action={verifyGoogleForCredentials}><button className="secondary-button compact-control">Verify with Google</button></form>}
        <AccountCredentialsForm username={account.username} hasPassword={hasPassword} />
        <div className="settings-session"><form action={logout}><button className="secondary-button">Sign out</button></form></div>
      </section>
      <section className="surface settings-section"><h2>Preferences</h2><PreferencesForm preferences={account.preferences} /></section>
      <section className="surface settings-section"><h2>Study plan</h2><p>Choose the examinations and sessions you are preparing for.</p>{account.preparationStartDate && <p>Current preparation period starts {account.preparationStartDate} ({account.preferences.timezone}).</p>}<Link className="text-link" href="/dashboard/exams">Manage examination choices</Link></section>
    </div>
    <footer><Logo stacked /></footer>
  </div>
}

