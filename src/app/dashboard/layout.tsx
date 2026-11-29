import { Shell } from "@/components/layouts/shell"
import { requireAccount, isAdministrator } from "@/lib/auth/guards"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const account = await requireAccount()
  return <Shell name={account.name} admin={isAdministrator(account)} privateApplications>{children}</Shell>
}
