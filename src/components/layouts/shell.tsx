"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { BriefcaseBusiness, ChevronDown, Menu, PanelLeftClose, PanelLeftOpen, Search, RotateCcw } from "lucide-react"
import { LayoutGroup, motion } from "motion/react"
import { layoutSpring } from "@/components/motion/tokens"
import { Logo } from "@/components/brand/logo"
import { ThemeControls } from "@/components/ui/theme"
import { WorkspaceDialog } from "@/components/ui/dialog"
import { adminItem, dashboardPath, groups } from "@/config/navigation"
import { logout } from "@/app/actions"

export function Shell({ name, admin = false, preview = false, privateApplications = false, children }: {
  name: string; admin?: boolean; preview?: boolean; privateApplications?: boolean; children: React.ReactNode
}) {
  const path = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [dialog, setDialog] = useState<"menu" | "search" | null>(null)
  const [query, setQuery] = useState("")
  const searchResults = useRef<HTMLDivElement>(null)
  const dialogTrigger = useRef<HTMLElement | null>(null)
  const profile = useRef<HTMLDetailsElement>(null)
  const isAdmin = path === "/admin"
  const navigationGroups = preview ? [...groups, { name: "Preparation", items: [{ slug: "revisions", label: "Revision Centre", icon: RotateCcw, description: "Review past material." }] }] : groups
  const baseGroups = privateApplications && !preview ? [...navigationGroups, { name: "Private", items: [{ slug: "applications", label: "Exam Applications", icon: BriefcaseBusiness, description: "Your recruitment application records." }] }] : navigationGroups
  const allGroups = baseGroups.map(group => group.name === "Account" && admin ? { ...group, items: [...group.items, adminItem] } : group)
  const href = (slug: string) => slug === "admin" ? "/admin" : preview ? (slug === "revisions" || !slug ? "/preview" : dashboardPath(slug)) : dashboardPath(slug)

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        dialogTrigger.current = document.activeElement as HTMLElement | null
        setQuery("")
        setDialog("search")
      }
      if (event.key === "Escape") profile.current?.removeAttribute("open")
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [])

  function closeDialog() {
    setDialog(null)
    requestAnimationFrame(() => dialogTrigger.current?.focus())
  }

  function navigation(insideDialog = false) {
    return <nav aria-label={insideDialog ? "Mobile navigation" : "Workspace navigation"} className="nav-groups">
      <LayoutGroup id={insideDialog ? "mobile-navigation" : "desktop-navigation"}>
      {allGroups.map(group => <div className="nav-group" key={group.name}>
        <div className="nav-heading">{group.name}</div>
        {group.items.map(({slug, label, icon: Icon}) =>
          <Link key={slug} href={href(slug)} prefetch={slug === "applications" ? false : undefined} aria-label={label} title={collapsed && !insideDialog ? label : undefined} aria-current={path === href(slug) ? "page" : undefined} onClick={insideDialog ? closeDialog : undefined}>
            {path === href(slug) && <motion.i className="nav-indicator" layoutId="current-page" transition={layoutSpring} />}
            <Icon size={17} /><span>{label}</span>
          </Link>)}
      </div>)}
      </LayoutGroup>
    </nav>
  }

  return <div className={collapsed ? "shell collapsed" : "shell"}>
    <a className="skip" href="#main">Skip to content</a>
    <aside className="sidebar">
      <Link className="sidebar-brand" href={preview ? "/preview" : "/dashboard"} aria-label="Shourya overview"><Logo markOnly={collapsed} /></Link>
      {!collapsed && <p className="sidebar-caption">{isAdmin ? "Administration" : "Study workspace"}</p>}
      {navigation()}
      <div className="sidebar-footer"><Logo markOnly /><span>Built by discipline.</span></div>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <button type="button" className="icon-button desktop-control" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}</button>
        <button type="button" className="icon-button mobile-control" aria-label="Open navigation" onClick={event => { dialogTrigger.current = event.currentTarget; setDialog("menu") }}><Menu size={21} /></button>
        <Link className="mobile-brand" href={preview ? "/preview" : "/dashboard"}><Logo /></Link>
        <span className="workspace-label">{isAdmin ? "Administration" : "Student workspace"}</span>
        <div className="topbar-tools">
          <button type="button" className="search-button" aria-label="Search workspace" onClick={event => { dialogTrigger.current = event.currentTarget; setQuery(""); setDialog("search") }}><Search size={17} /><span>Search</span><kbd>Ctrl K</kbd></button>
          <ThemeControls />
          <details className="profile-menu" ref={profile}>
            <summary aria-label="Account menu"><span className="avatar">{name.charAt(0).toUpperCase()}</span><ChevronDown size={13} /></summary>
            <div className="profile-popover">
              <strong>{name}</strong>
              <Link href={preview ? "/login" : "/dashboard/settings"} onClick={() => profile.current?.removeAttribute("open")}>{preview ? "Go to sign in" : "Account settings"}</Link>
              {!preview && <form action={logout}><button type="submit">Sign out</button></form>}
            </div>
          </details>
        </div>
      </header>
      <main id="main" className="main-content">{children}</main>
    </div>
    <WorkspaceDialog open={dialog !== null} onOpenChange={open => { if (!open) closeDialog() }} title={dialog === "menu" ? "Workspace navigation" : "Search workspace"}>
      {dialog === "menu" ? navigation(true) : <>
        <input className="search-input" aria-label="Search pages" placeholder="Find a page…" value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => {
          if (event.key === "ArrowDown") {
            event.preventDefault()
            searchResults.current?.querySelector("a")?.focus()
          }
        }} />
        <div className="command-results" ref={searchResults} onKeyDown={event => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
          const options = Array.from(event.currentTarget.querySelectorAll("a"))
          const index = options.indexOf(document.activeElement as HTMLAnchorElement)
          if (index < 0) return
          event.preventDefault()
          const next = index + (event.key === "ArrowDown" ? 1 : -1)
          if (next < 0 && event.currentTarget.previousElementSibling instanceof HTMLInputElement) event.currentTarget.previousElementSibling.focus()
          else options[next]?.focus()
        }}>
          {allGroups.flatMap(group => group.items).filter(item => item.label.toLowerCase().includes(query.trim().toLowerCase())).map(({ slug, label, icon: Icon }) =>
            <Link key={slug} href={href(slug)} prefetch={slug === "applications" ? false : undefined} onClick={closeDialog}><Icon size={17} />{label}</Link>
          )}
          {!allGroups.some(group => group.items.some(item => item.label.toLowerCase().includes(query.trim().toLowerCase()))) && <p>No matching pages.</p>}
        </div>
      </>}
    </WorkspaceDialog>
  </div>
}
