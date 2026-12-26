"use client"

import Link from "next/link"

import { ChevronEndIcon } from "@/components/icons"
import { LinePlate, StepIcon } from "@/components/learn/step-icon"
import { De, Rich } from "@/components/learn/text"
import { Button } from "@/components/ui/button"
import { useNow } from "@/lib/learn/clock"
import { course, lessonOutline, lineOf, practiceHref, stepHref } from "@/lib/learn/course"
import { draftShare, isStepDone, lessonProgress, nextStep, type Progress } from "@/lib/learn/progress"
import { formatNumber, formatPercent } from "@/lib/persian"

/** Departure board of a German station; the next train is the next stop of the course. */
export function Board({ progress }: { progress: Progress | null }) {
  const now = useNow()
  const { step, draft } = (progress ? nextStep(progress, now) : { step: course[0], draft: undefined }) ?? {}
  const lesson = step && lessonOutline(step.lesson)
  if (progress && !lesson) return <Terminus />
  const upcoming = step ? course.slice(course.indexOf(step) + 1).filter((s) => !progress || !isStepDone(progress, s.id)).slice(0, 2) : []
  const { done, total } = progress && lesson ? lessonProgress(progress, lesson.n) : { done: 0, total: 1 }
  const begun = progress && Object.keys(progress.done).length + Object.keys(progress.skipped).length + Object.keys(progress.drafts).length > 0

  return (
    <section data-board aria-label="حرکت بعدی" className="flex flex-col gap-5 rounded-xl bg-inverse p-5 shadow-panel">
      <div className="flex items-center justify-between text-sm text-muted-foreground" dir="ltr">
        <De className="font-semibold tracking-wide">Abfahrt</De>
        <De className="font-semibold tabular-nums">{now ? clock(now) : "\u00a0"}</De>
      </div>
      <div className={progress ? "flex flex-col gap-2" : "invisible flex flex-col gap-2"}>
        <div className="flex items-center gap-3" dir="ltr">
          {lesson && <LinePlate line={lineOf(lesson)} className="text-lg" />}
          {lesson && <Flaps text={lesson.city} />}
        </div>
        <h1 className="text-lg leading-snug font-bold">{lesson && <>درس {formatNumber(lesson.n)}: {lesson.fa}</>}</h1>
        <p className="leading-relaxed text-muted-foreground">{lesson?.goal}</p>
      </div>
      <div className={progress ? "flex flex-col gap-3" : "invisible flex flex-col gap-3"}>
        <div className="flex gap-1" role="img" aria-label={`${formatNumber(done)} ایستگاه از ${formatNumber(total)}`}>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={i < done ? "h-1.5 flex-1 rounded-full bg-success" : i === done ? "h-1.5 flex-1 rounded-full bg-foreground" : "h-1.5 flex-1 rounded-full bg-muted"} />
          ))}
        </div>
        {step && (
          <Button asChild color="primary" fullWidth>
            <Link href={draft ? practiceHref(step) : stepHref(step)}>
              <StepIcon kind={step.kind} className="size-5" />
              <span className="min-w-0 truncate [&_bdi]:text-current"><Rich>{draft ? `ادامهٔ ${step.title}، ${formatPercent(draftShare(draft))}` : begun ? step.title : "سوار شو، از صفر شروع کنیم"}</Rich></span>
              <ChevronEndIcon className="size-5" />
            </Link>
          </Button>
        )}
        <ul className="flex flex-col gap-2 pt-1 text-sm text-muted-foreground">
          {upcoming.map((next) => (
            <li key={next.id} className="flex items-center gap-2">
              <StepIcon kind={next.kind} className="size-4 shrink-0" />
              <span className="min-w-0 truncate"><Rich>{next.title}</Rich></span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Flaps({ text }: { text: string }) {
  return (
    <De className="flex min-w-0 flex-wrap gap-0.5 text-2xl leading-none font-bold perspective-near" aria-label={text}>
      {[...text].map((letter, i) => (
        <span
          key={`${text}${i}`}
          aria-hidden
          className="inline-flex h-9 min-w-5 animate-flap items-center justify-center rounded-sm bg-inverse-raised px-0.5"
          style={{ animationDelay: `${i * 35}ms` }}
        >
          {letter}
        </span>
      ))}
    </De>
  )
}

function Terminus() {
  return (
    <section data-board className="flex flex-col gap-4 rounded-xl bg-inverse p-5 shadow-panel">
      <De className="self-end text-sm font-semibold text-muted-foreground">Endstation</De>
      <h1 className="text-xl leading-snug font-bold">به ایستگاه آخر رسیدی. تبریک!</h1>
      <p className="leading-relaxed text-muted-foreground">
        هر ۱۸ درس A1 و A2 را تمام کردی. با مرور روزانه، کلمه‌ها را تازه نگه دار.
      </p>
      <Button asChild color="primary" fullWidth>
        <Link href="/review">برو به مرور</Link>
      </Button>
    </section>
  )
}

const clock = (time: number) => new Date(time).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })
