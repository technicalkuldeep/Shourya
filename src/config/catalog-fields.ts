import { artworkKeys, photos, resourceTypes, type CatalogKind } from "./preparation"

export type CatalogField = { key: string; label: string; kind?: "text" | "area" | "number" | "url" | "date" | "select" | "one" | "many"; options?: readonly string[]; ref?: CatalogKind; required?: boolean }
export const fields: Record<CatalogKind, CatalogField[]> = {
  exam: [
    { key: "date", label: "Exam date", kind: "date" }, { key: "subjects", label: "Subjects", kind: "many", ref: "subject" },
    { key: "cover", label: "Cover photo", kind: "select", options: photos },
    { key: "reference", label: "Official reference", kind: "url" },
    { key: "scoring", label: "Scoring rules", kind: "area" }, { key: "eligibility", label: "Eligibility", kind: "area" },
  ],
  variant: [{ key: "exam", label: "Exam", kind: "one", ref: "exam", required: true }, { key: "subjects", label: "Variant subjects", kind: "many", ref: "subject" }, { key: "cover", label: "Cover photo", kind: "select", options: photos }, { key: "date", label: "Exam date", kind: "date" }],
  subject: [{ key: "illustration", label: "Fallback illustration", kind: "one", ref: "illustration" }],
  category: [{ key: "subject", label: "Subject", kind: "one", ref: "subject", required: true }],
  chapter: [
    { key: "subject", label: "Subject", kind: "one", ref: "subject", required: true }, { key: "category", label: "Category", kind: "one", ref: "category" },
    { key: "template", label: "Preparation template", kind: "one", ref: "template" }, { key: "illustration", label: "Illustration", kind: "one", ref: "illustration" },
    { key: "difficulty", label: "Difficulty", kind: "select", options: ["Foundation", "Intermediate", "Advanced"] },
    { key: "estimate", label: "Estimated minutes", kind: "number" }, { key: "aliases", label: "Aliases and official topic references", kind: "area" },
  ],
  subtopic: [{ key: "chapter", label: "Chapter", kind: "one", ref: "chapter", required: true }],
  mapping: [
    { key: "exam", label: "Exam", kind: "one", ref: "exam", required: true }, { key: "variant", label: "Variant", kind: "one", ref: "variant" },
    { key: "chapter", label: "Chapter", kind: "one", ref: "chapter", required: true }, { key: "subtopics", label: "Applicable subtopics", kind: "many", ref: "subtopic" },
    { key: "depth", label: "Required depth" }, { key: "priority", label: "Priority", kind: "number" },
    { key: "weightage", label: "Historical question weightage", kind: "number" }, { key: "reference", label: "Reference", kind: "url" },
  ],
  template: [{ key: "subjects", label: "Applicable subjects", kind: "many", ref: "subject" }, { key: "activities", label: "Activities", kind: "area" }],
  illustration: [
    { key: "builtin", label: "Built-in illustration", kind: "select", options: artworkKeys }, { key: "image", label: "Licensed HTTPS image", kind: "url" },
    { key: "alt", label: "Alternative text", required: true }, { key: "attribution", label: "Attribution and licence" },
    { key: "position", label: "Image position", kind: "select", options: ["center", "top", "bottom", "left", "right"] },
  ],
  provider: [{ key: "reference", label: "Provider website", kind: "url" }],
  shared: [
    { key: "chapter", label: "Chapter", kind: "one", ref: "chapter", required: true }, { key: "subtopic", label: "Subtopic", kind: "one", ref: "subtopic" },
    { key: "provider", label: "Provider", kind: "one", ref: "provider" }, { key: "resourceType", label: "Type", kind: "select", options: resourceTypes, required: true },
    { key: "url", label: "URL", kind: "url" }, { key: "duration", label: "Duration in minutes", kind: "number" },
  ],
}
