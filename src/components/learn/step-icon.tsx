import { ChatIcon, GuideIcon, MicIcon, QuoteIcon } from "@/components/icons"
import { TrophyIcon, WordsIcon } from "@/components/learn/icons"
import type { StepKind } from "@/lib/learn/types"

const ICONS = {
  words: WordsIcon,
  grammar: GuideIcon,
  dialog: ChatIcon,
  alltag: QuoteIcon,
  sound: MicIcon,
  exam: TrophyIcon,
} satisfies Record<StepKind, unknown>

export const KIND_LABEL: Record<StepKind, string> = {
  words: "کلمه",
  grammar: "گرامر",
  dialog: "شنیدن",
  alltag: "اصطلاح",
  sound: "شنیدن و گفتن",
  exam: "۲۰ سؤال، قبولی ۸۰٪",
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
