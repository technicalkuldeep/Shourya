export const catalog = {
  exam: "Examinations", variant: "Exam variants", subject: "Subjects", category: "Categories",
  chapter: "Chapters", subtopic: "Subtopics", mapping: "Exam mappings", template: "Preparation templates",
  illustration: "Illustration library", provider: "Resource providers", shared: "Shared resources",
} as const
export type CatalogKind = keyof typeof catalog
export const artworkKeys = ["triangle", "blocks", "percentage", "polity", "type", "globe"] as const
export const photos = ["garuda", "ima", "flight", "rafale", "formation", "academy"] as const
export const resourceTypes = ["YouTube video", "YouTube playlist", "Website", "Testbook", "Journey Extraordinary", "PDF", "Notes", "Practice sheet", "Previous-year paper", "Other"] as const
