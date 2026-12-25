"use client"

import Link from "next/link"
import { useState } from "react"

import { CheckIcon, ChevronDownIcon, LockIcon, TrainIcon } from "@/components/icons"
import { KIND_LABEL, LinePlate, StepIcon } from "@/components/learn/step-icon"
import { De, Rich } from "@/components/learn/text"
import { Button } from "@/components/ui/button"
import { ControlSizeProvider } from "@/components/ui/control-size"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { outline, stepsOf } from "@/lib/learn/course"
import { currentStep, isLessonDone, isStepDone, isStepOpen, lessonProgress, type Progress } from "@/lib/learn/progress"
import type { LessonOutline } from "@/lib/learn/types"
import { formatNumber } from "@/lib/persian"
import { cn } from "@/lib/utils"

const LINES = [
  { line: "U1", level: "A1", title: "خط یک", text: "سطح A1: خودت را معرفی کن، خرید کن، قرار بگذار" },
  { line: "U2", level: "A2", title: "خط دو", text: "سطح A2: کار، سفر، سلامتی و زندگی در آلمان" },
] as const

export function MetroMap({ progress }: { progress: Progress }) {
  const here = currentStep(progress)
  const [open, setOpen] = useState<number | null>(here?.lesson ?? null)
  const [asked, setAsked] = useState<LessonOutline | null>(null)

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
                current={here?.lesson === lesson.n}
                expanded={open === lesson.n}
                last={i === list.length - 1}
                onToggle={() => setOpen(open === lesson.n ? null : lesson.n)}
                onLocked={() => setAsked(lesson)}
              />
            ))}
          </ol>
        </section>
      ))}
      <Drawer open={asked !== null} onOpenChange={(next) => !next && setAsked(null)}>
        <DrawerContent className="mx-auto max-w-xl">
          {asked && (
            <ControlSizeProvider size="xl">
              <DrawerHeader className="text-start">
                <DrawerTitle>
                  درس {formatNumber(asked.n)} هنوز بسته است
                </DrawerTitle>
                <DrawerDescription className="leading-relaxed">
                  یا درس‌ها را به ترتیب جلو برو، یا اگر این‌ها را بلدی آزمون پرش بده: ۲۰ سؤال از درس‌های قبل. با ۸۰٪ جواب درست، قطار مستقیم به <De>{asked.city}</De> می‌رود.
                </DrawerDescription>
              </DrawerHeader>
              <DrawerFooter className="pb-[max(1rem,env(safe-area-inset-bottom))]">
                <Button asChild color="primary" fullWidth>
                  <Link href={`/sprung/${asked.n}`}>آزمون پرش می‌دهم</Link>
                </Button>
                <DrawerClose asChild>
                  <Button variant="ghost" fullWidth>به ترتیب جلو می‌روم</Button>
                </DrawerClose>
              </DrawerFooter>
            </ControlSizeProvider>
          )}
        </DrawerContent>
      </Drawer>
    </>
  )
}

type StationProps = {
  lesson: LessonOutline
  line: "U1" | "U2"
  progress: Progress
  current: boolean
  expanded: boolean
  last: boolean
  onToggle: () => void
  onLocked: () => void
}

function Station({ lesson, line, progress, current, expanded, last, onToggle, onLocked }: StationProps) {
  const steps = stepsOf(lesson)
  const done = isLessonDone(progress, lesson.n)
  const reachable = done || current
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
        aria-expanded={reachable ? expanded : undefined}
        aria-controls={reachable && expanded ? panel : undefined}
        onClick={reachable ? onToggle : onLocked}
      >
        <span className="flex w-10 shrink-0 justify-center">
          <span
            className={cn(
              "flex size-8 items-center justify-center rounded-full border-4 bg-background",
              reachable ? edge : "border-muted",
              reachable ? ink : "text-muted-foreground",
            )}
          >
            {done ? <CheckIcon className="size-4" strokeWidth={3} /> : current ? <TrainIcon className="size-4" strokeWidth={2} /> : <LockIcon className="size-3.5" />}
          </span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={cn("text-base font-semibold", !reachable && "text-muted-foreground")}>
            {formatNumber(lesson.n)}. {lesson.fa}
          </span>
          <span className="text-sm font-normal text-muted-foreground">
            <De>{lesson.city}</De>
            {current && <> · {formatNumber(finished)} از {formatNumber(total)} ایستگاه</>}
            {!reachable && <span className="sr-only"> · بسته</span>}
          </span>
        </span>
        {reachable && <ChevronDownIcon className={cn("size-5 text-muted-foreground transition-transform", expanded && "rotate-180")} />}
      </Button>
      {reachable && expanded && (
        <ol id={panel} className="relative flex animate-screen flex-col pb-4">
          {steps.map((step) => {
            const stepDone = isStepDone(progress, step.id)
            const isOpen = isStepOpen(progress, step.id)
            const next = isOpen && !stepDone
            const accuracy = progress.done[step.id]?.acc
            const row = (
              <>
                <span aria-hidden className="flex w-10 shrink-0 justify-center">
                  <span className={cn("size-3 rounded-full border-2 bg-background", isOpen ? edge : "border-muted", stepDone && track)} />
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
                  <span className={cn("text-sm leading-relaxed font-medium", !isOpen && "text-muted-foreground")}><Rich>{step.title}</Rich></span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {KIND_LABEL[step.kind]}
                    {accuracy !== undefined && <> · دقت {formatNumber(Math.round(accuracy * 100))}٪</>}
                    {next && " · ایستگاه بعدی"}
                  </span>
                </span>
                {stepDone && <CheckIcon className="size-5 text-success-subtle-foreground" aria-label="تمام شده" />}
                {!isOpen && <LockIcon className="size-4 text-muted-foreground" aria-label="بسته" />}
              </>
            )
            const shape = "h-auto min-h-14 w-full justify-start gap-4 rounded-xl px-0 py-2 pe-3 text-start whitespace-normal has-[>svg]:ps-0 has-[>svg]:pe-3"
            return (
              <li key={step.id}>
                {isOpen ? (
                  <Button asChild variant="ghost" color="default" className={cn(shape, "hover:bg-muted", next && "bg-primary-subtle", next && line === "U2" && "bg-violet-subtle")}>
                    <Link href={`/lernen/${lesson.n}/${step.key}`}>{row}</Link>
                  </Button>
                ) : (
                  <div className={cn("flex items-center", shape)}>{row}</div>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </li>
  )
}
