import "server-only"
import type { OverviewData } from "@/components/dashboard/overview"

export const previewData: OverviewData = {
  objectives: [
    { name: "Trigonometry", subject: "Mathematics", activity: "Concept review", progress: 64 },
    { name: "Profit and Loss", subject: "Mathematics", activity: "Practice set", progress: 35, illustration: "blocks" },
    { name: "Percentage", subject: "Mathematics", activity: "Practice set", progress: 46, illustration: "percentage" },
    { name: "Indian Polity", subject: "General Knowledge", activity: "Chapter notes", progress: 20, illustration: "polity" },
    { name: "Vocabulary", subject: "English", activity: "Recall practice", progress: 80 },
  ],
  subjectProgress: { Mathematics: 54, English: 72, Reasoning: 43, "General Knowledge": 28 },
  minutes: [35, 70, 50, 102, 76, 115, 94].map((value, index) => ({ value, label: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index] })),
  scores: [51, 62, 59, 75].map((value, index) => ({ value, label: "Mock " + (index + 1) })),
  consistency: Array.from({ length: 56 }, (_, index) => [0, 1, 0, 2, 3, 2, 4, 1, 0, 2, 4][index % 11]),
  streak: 5,
  best: 12,
}
