import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { StepSession } from "@/components/learn/session/step-session"
import { course, findStep } from "@/lib/learn/course"

type Props = { params: Promise<{ n: string; step: string }> }

export const generateStaticParams = () =>
  course.filter((step) => step.parts).map((step) => ({ n: String(step.lesson), step: step.key }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { n, step } = await params
  const title = findStep(`${n}.${step}`)?.title
  return { title: title && `تمرین: ${title}` }
}

/** The practice of a section; the section page itself is one level up. */
export default async function Page({ params }: Props) {
  const { n, step } = await params
  const id = `${n}.${step}`
  if (!findStep(id)?.parts) notFound()
  return <StepSession key={id} id={id} />
}
