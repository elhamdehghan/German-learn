import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { StepSession } from "@/components/learn/session/step-session"
import { course, findStep } from "@/lib/learn/course"

type Props = { params: Promise<{ n: string; step: string }> }

export const generateStaticParams = () => course.map((step) => ({ n: String(step.lesson), step: step.key }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { n, step } = await params
  return { title: findStep(`${n}.${step}`)?.title.replace(/[{}]/g, "") }
}

export default async function Page({ params }: Props) {
  const { n, step } = await params
  const id = `${n}.${step}`
  if (!findStep(id)) notFound()
  return <StepSession key={id} id={id} />
}
