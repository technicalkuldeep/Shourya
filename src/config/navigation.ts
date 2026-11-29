import { LayoutGrid, CalendarDays, Plane, BookOpen, ChartNoAxesCombined, BookText, ClipboardList, Settings, Shield } from "lucide-react"

export const groups = [
  { name: "Workspace", items: [
    { slug: "", label: "Overview", icon: LayoutGrid, description: "Your preparation at a glance." },
    { slug: "planner", label: "Daily Planner", icon: CalendarDays, description: "Choose and complete study targets." },
    { slug: "exams", label: "My Examinations", icon: Plane, description: "Choose your examination sessions." },
    { slug: "syllabus", label: "My Syllabus", icon: BookOpen, description: "Follow your preparation chapter by chapter." },
    { slug: "analytics", label: "Progress", icon: ChartNoAxesCombined, description: "Review target and chapter completion." },
    { slug: "mocks", label: "Mock Tests", icon: ClipboardList, description: "Record and compare external mock results." },
    { slug: "journal", label: "Study History", icon: BookText, description: "Review past study targets." },
  ] },
  { name: "Account", items: [
    { slug: "settings", label: "Settings", icon: Settings, description: "Manage your profile and preferences." },
  ] },
]

export const adminItem = { slug: "admin", label: "Administration", icon: Shield, description: "Manage the preparation catalogue." }
export const dashboardPath = (slug: string) => "/dashboard" + (slug ? "/" + slug : "")

