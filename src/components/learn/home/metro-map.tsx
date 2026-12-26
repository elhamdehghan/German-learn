"use client"

import Link from "next/link"
import { useState } from "react"

import { CheckIcon, ChevronDownIcon, TrainIcon } from "@/components/icons"
import { LinePlate, StepIcon, stepLabel } from "@/components/learn/step-icon"
import { De, Rich } from "@/components/learn/text"
import { Button } from "@/components/ui/button"
import { outline, stepHref, stepsOf } from "@/lib/learn/course"
import { useNow } from "@/lib/learn/clock"
import { draftShare, isLessonDone, isStepDone, lessonProgress, nextStep, openDraft, type Progress } from "@/lib/learn/progress"
import type { LessonOutline } from "@/lib/learn/types"
import { formatNumber, formatPercent } from "@/lib/persian"
import { cn } from "@/lib/utils"

const LINES = [
  { line: "U1", level: "A1", title: "خط یک", text: "سطح A1: خودت را معرفی کن، خرید کن، قرار بگذار" },
  { line: "U2", level: "A2", title: "خط دو", text: "سطح A2: کار، سفر، سلامتی و زندگی در آلمان" },
] as const

export function MetroMap({ progress }: { progress: Progress }) {
  const now = useNow()
  const here = nextStep(progress, now)?.step
  const [open, setOpen] = useState<number | null>(here?.lesson ?? null)

  return (
    <>
      {LINES.map(({ line, level, title, text }) => (
        <section key={line} className="flex flex-col gap-4">
          <header className="flex items-center gap-3">
            <LinePlate line={line} className="text-lg" />
            <div className="min-w-0">
              <h2 className="text-lg leading-snug font-bold">{title}</h2>
              <p className="text-sm text-muted-foreground"><Rich>{text}</Rich></p>
            </div>
          </header>
          <ol className="flex flex-col">
            {outline.filter((lesson) => lesson.level === level).map((lesson, i, list) => (
              <Station
                key={lesson.n}
                lesson={lesson}
                line={line}
                progress={progress}
                now={now}
                nextStep={here?.lesson === lesson.n ? here.id : undefined}
                expanded={open === lesson.n}
                last={i === list.length - 1}
                onToggle={() => setOpen(open === lesson.n ? null : lesson.n)}
              />
            ))}
          </ol>
        </section>
      ))}
    </>
  )
}

type StationProps = {
  lesson: LessonOutline
  line: "U1" | "U2"
  progress: Progress
  now: number
  /** Id of the stop the train waits at, when it is in this lesson. */
  nextStep?: string
  expanded: boolean
  last: boolean
  onToggle: () => void
}

function Station({ lesson, line, progress, now, nextStep, expanded, last, onToggle }: StationProps) {
  const steps = stepsOf(lesson)
  const done = isLessonDone(progress, lesson.n)
  const current = nextStep !== undefined
  const { done: finished, total } = lessonProgress(progress, lesson.n)
  const track = line === "U1" ? "bg-primary" : "bg-violet"
  const edge = line === "U1" ? "border-primary" : "border-violet"
  const ink = line === "U1" ? "text-primary" : "text-violet-subtle-foreground"
  const panel = `lesson-${lesson.n}`

  return (
    <li className="relative">
      {!last && (
        <span aria-hidden className={cn("absolute start-5 top-7 -bottom-7 w-1.5 -translate-x-1/2 rtl:translate-x-1/2", done ? track : "bg-muted")} />
      )}
      <Button
        variant="ghost"
        color="default"
        className="relative h-auto min-h-14 w-full justify-start gap-4 rounded-xl px-0 py-2 pe-2 text-start whitespace-normal hover:bg-muted has-[>svg]:ps-0 has-[>svg]:pe-2"
        aria-expanded={expanded}
        aria-controls={expanded ? panel : undefined}
        onClick={onToggle}
      >
        <span className="flex w-10 shrink-0 justify-center">
          <span
            className={cn(
              "flex size-8 items-center justify-center rounded-full border-4 bg-background",
              edge,
              ink,
            )}
          >
            {done ? <CheckIcon className="size-4" strokeWidth={3} /> : current && <TrainIcon className="size-4" strokeWidth={2} />}
          </span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-base font-semibold">
            {formatNumber(lesson.n)}. {lesson.fa}
          </span>
          <span className="text-sm font-normal text-muted-foreground">
            <De>{lesson.city}</De>
            {(current || (!done && finished > 0)) && <> · {formatNumber(finished)} از {formatNumber(total)} ایستگاه</>}
          </span>
        </span>
        <ChevronDownIcon className={cn("size-5 text-muted-foreground transition-transform", expanded && "rotate-180")} />
      </Button>
      {expanded && (
        <ol id={panel} className="relative flex animate-screen flex-col pb-4">
          {steps.map((step) => {
            const stepDone = isStepDone(progress, step.id)
            const next = step.id === nextStep
            const draft = openDraft(progress, step.id, now)
            const accuracy = progress.done[step.id]?.acc
            const row = (
              <>
                <span aria-hidden className="flex w-10 shrink-0 justify-center">
                  <span className={cn("size-3 rounded-full border-2 bg-background", edge, stepDone && track)} />
                </span>
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-lg",
                    next ? (line === "U1" ? "bg-primary text-primary-foreground" : "bg-violet text-violet-foreground") : "bg-muted text-muted-foreground",
                  )}
                >
                  <StepIcon kind={step.kind} className="size-5" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm leading-relaxed font-medium"><Rich>{step.title}</Rich></span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {stepLabel(step)}
                    {accuracy !== undefined && <> · دقت {formatNumber(Math.round(accuracy * 100))}٪</>}
                    {step.kind === "exam" && !stepDone && done && " · بدون آزمون گذشتی"}
                    {draft ? ` · نیمه‌کاره، ${formatPercent(draftShare(draft))}` : next && " · ایستگاه بعدی"}
                  </span>
                </span>
                {stepDone && <CheckIcon className="size-5 text-success-subtle-foreground" aria-label="تمام شده" />}
              </>
            )
            const shape = "h-auto min-h-14 w-full justify-start gap-4 rounded-xl px-0 py-2 pe-3 text-start whitespace-normal has-[>svg]:ps-0 has-[>svg]:pe-3"
            return (
              <li key={step.id}>
                <Button asChild variant="ghost" color="default" className={cn(shape, "hover:bg-muted", next && "bg-primary-subtle", next && line === "U2" && "bg-violet-subtle")}>
                  <Link href={stepHref(step)}>{row}</Link>
                </Button>
              </li>
            )
          })}
        </ol>
      )}
    </li>
  )
}
