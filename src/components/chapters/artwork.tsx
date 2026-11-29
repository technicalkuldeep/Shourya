import Image from "next/image"

const subjects = { Mathematics: "triangle", English: "type", Reasoning: "blocks", "General Knowledge": "globe" } as const
export type Subject = keyof typeof subjects
export type Illustration = typeof subjects[Subject] | "percentage" | "polity"

export function ChapterArtwork({ subject, image, illustration, position = "center" }: {
  subject: Subject; image?: string; illustration?: Illustration; position?: string
}) {
  const src = image ?? "/images/chapters/editorial/" + (illustration ?? subjects[subject]) + ".webp"
  return <div className="chapter-art"><Image src={src} alt="" fill sizes="(max-width: 650px) 75vw, 340px" style={{ objectPosition: position }} /></div>
}
