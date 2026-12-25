import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { SkipSession } from "@/components/learn/session/skip-session"
import { outline } from "@/lib/learn/course"

export const metadata: Metadata = { title: "آزمون پرش" }

const targets = outline.slice(1).map((lesson) => String(lesson.n))

export const generateStaticParams = () => targets.map((n) => ({ n }))

export default async function Page({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params
  if (!targets.includes(n)) notFound()
  return <SkipSession target={Number(n)} />
}
