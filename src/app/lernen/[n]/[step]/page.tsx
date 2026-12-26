import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { SectionPage } from "@/components/learn/section"
import { StepSession } from "@/components/learn/session/step-session"
import { course, findStep, loadLesson } from "@/lib/learn/course"

type Props = { params: Promise<{ n: string; step: string }> }

export const generateStaticParams = () => course.map((step) => ({ n: String(step.lesson), step: step.key }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { n, step } = await params
  return { title: findStep(`${n}.${step}`)?.title.replace(/[{}]/g, "") }
}

export default async function Page({ params }: Props) {
  const { n, step } = await params
  const id = `${n}.${step}`
  const stop = findStep(id)
  if (!stop) notFound()
  if (stop.parts) return <SectionPage lesson={await loadLesson(stop.lesson)} step={stop} />
  return <StepSession key={id} id={id} />
}
