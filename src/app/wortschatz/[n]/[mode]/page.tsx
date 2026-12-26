import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { VocabSession } from "@/components/learn/session/vocab-session"
import { VOCAB_LESSONS } from "@/lib/learn/course"
import { VOCAB_MODES } from "@/lib/learn/vocab"

type Props = { params: Promise<{ n: string; mode: string }> }

export const metadata: Metadata = { title: "تمرین لغت" }

export const generateStaticParams = () => VOCAB_LESSONS.flatMap((n) => VOCAB_MODES.map((mode) => ({ n: String(n), mode })))

export default async function Page({ params }: Props) {
  const { n, mode } = await params
  const lesson = VOCAB_LESSONS.find((entry) => String(entry) === n)
  const wanted = VOCAB_MODES.find((entry) => entry === mode)
  if (!lesson || !wanted) notFound()
  return <VocabSession key={`${n}-${mode}`} n={lesson} mode={wanted} />
}
