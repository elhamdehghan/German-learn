import { ChatIcon, FileTextIcon, GuideIcon, MicIcon, QuoteIcon } from "@/components/icons"
import { TrophyIcon, WordsIcon } from "@/components/learn/icons"
import { lessonOutline } from "@/lib/learn/course"
import type { Step, StepKind } from "@/lib/learn/types"
import { formatNumber } from "@/lib/persian"

const ICONS = {
  words: WordsIcon,
  grammar: GuideIcon,
  dialog: ChatIcon,
  alltag: QuoteIcon,
  sound: MicIcon,
  form: FileTextIcon,
  exam: TrophyIcon,
} satisfies Record<StepKind, unknown>

export const KIND_LABEL: Record<StepKind, string> = {
  words: "کلمه",
  grammar: "گرامر",
  dialog: "شنیدن",
  alltag: "اصطلاح",
  sound: "شنیدن و گفتن",
  form: "فرم",
  exam: "۲۰ سؤال، قبولی ۸۰٪",
}

/** What is inside a stop. A section lists its parts, e.g. «گفت‌وگو، ۲۴ کلمه». */
export function stepLabel(step: Step): string {
  if (!step.parts) return KIND_LABEL[step.kind]
  const { words = [], grammar = [] } = lessonOutline(step.lesson) ?? {}
  const wordCount = words.reduce((sum, group, i) => sum + (step.parts?.includes(`w${i}`) ? group.count : 0), 0)
  const topicCount = grammar.filter((_, i) => step.parts?.includes(`g${i}`)).length
  return [
    step.parts.includes("f") && "فرم کامل",
    step.parts.includes("d") && "گفت‌وگو",
    topicCount > 0 && `${formatNumber(topicCount)} موضوع`,
    wordCount > 0 && `${formatNumber(wordCount)} کلمه`,
    step.parts.includes("a") && "اصطلاح",
    step.parts.includes("s") && "تلفظ",
  ]
    .filter(Boolean)
    .join("، ")
}

export function StepIcon({ kind, className }: { kind: StepKind; className?: string }) {
  const Icon = ICONS[kind]
  return <Icon className={className} />
}

/** Number plate of a metro line. */
export function LinePlate({ line, className = "" }: { line: "U1" | "U2"; className?: string }) {
  const tone = line === "U1" ? "bg-primary text-primary-foreground" : "bg-violet text-violet-foreground"
  return (
    <bdi lang="de" dir="ltr" className={`inline-flex items-center rounded-md px-2 py-0.5 font-bold ${tone} ${className}`}>
      {line}
    </bdi>
  )
}
