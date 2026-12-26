"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useState } from "react"

import { StepIcon } from "@/components/learn/step-icon"
import { Button } from "@/components/ui/button"
import { useNow } from "@/lib/learn/clock"
import { course, findStep, lessonOutline, lineOf, loadLesson, stepHref } from "@/lib/learn/course"
import { applySession, closeDraft, isStepDone, skipExam, streak } from "@/lib/learn/progress"
import { buildStep, seeded } from "@/lib/learn/session"
import { deviceId, getProgress, updateProgress, useProgress } from "@/lib/learn/store"

import { SessionLoading, SessionNotice } from "./loading"
import { type Outcome, Player } from "./player"
import { Result } from "./result"
import { useSession } from "./use-session"

const PASS = 0.8

export function StepSession({ id }: { id: string }) {
  const step = findStep(id)!
  const lesson = lessonOutline(step.lesson)!
  const router = useRouter()
  const progress = useProgress()
  const now = useNow()
  const [done, setDone] = useState<{ outcome: Outcome; xp: number; passed: boolean; missed: { de: string; fa: string }[] } | null>(null)
  const [started, setStarted] = useState(false)
  const exam = step.kind === "exam"
  const nextStop = course[course.indexOf(step) + 1]

  const build = useCallback(
    async (seed: number) => {
      const current = findStep(id)!
      return buildStep(await loadLesson(current.lesson), current, seeded(seed), getProgress().words)
    },
    [id],
  )
  const session = useSession(id, build)

  if (!progress) return <SessionLoading />
  if (session.failed) {
    return <SessionNotice title="درس بارگذاری نشد" text="اینترنت را بررسی کن و دوباره وارد این درس شو." />
  }

  const skip = {
    label: nextStop ? `بدون آزمون برو به درس ${nextStop.lesson.toLocaleString("fa-IR")}` : "دوره را بدون آزمون تمام کن",
    onClick: () => {
      updateProgress((p) => skipExam(p, step.lesson, Date.now()))
      router.push(nextStop ? stepHref(nextStop) : "/")
    },
  }

  async function onDone(outcome: Outcome) {
    const passed = !exam || outcome.accuracy >= PASS
    const repeat = isStepDone(getProgress(), id)
    const xp = passed ? (repeat ? 5 : exam ? 20 : 10) + (outcome.accuracy === 1 ? 5 : 0) : 5
    updateProgress((p) =>
      applySession(closeDraft(p, id, Date.now()), {
        stepId: passed ? id : undefined,
        accuracy: outcome.accuracy,
        xp,
        words: outcome.words,
        now: Date.now(),
        device: deviceId(),
      }),
    )
    const words = (await loadLesson(step.lesson)).words.flatMap((group) => group.items)
    const missed = words.filter((w) => outcome.missedWords.includes(w.id)).slice(0, 6)
    setDone({ outcome, xp, passed, missed })
  }

  if (done) {
    const later = course.slice(course.indexOf(step) + 1)
    // Stops of this lesson that were already done out of order are passed over.
    const following = later.find((s) => s.lesson === step.lesson && !isStepDone(progress, s.id)) ?? later[0]
    const nextLesson = following && lessonOutline(following.lesson)
    const newCity = exam && nextLesson && nextLesson.n !== lesson.n
    return (
      <Result
        passed={done.passed}
        celebrate={exam || done.outcome.accuracy === 1}
        title={!done.passed ? "هنوز کمی مانده" : exam ? `درس ${lesson.fa} تمام شد!` : done.outcome.accuracy === 1 ? "بی‌نقص!" : "یک ایستگاه جلوتر رفتی"}
        text={
          !done.passed
            ? "برای رد شدن ۸۰٪ جواب درست لازم است. نکته‌های زیر را مرور کن و دوباره امتحان کن."
            : exam
              ? nextLesson
                ? `بلیتت مهر خورد. مقصد بعدی: {${nextLesson.city}}`
                : "همهٔ راه را آمدی، از {Tübingen} تا {Bodensee}. Herzlichen Glückwunsch!"
              : `${done.outcome.right.toLocaleString("fa-IR")} جواب از ${done.outcome.total.toLocaleString("fa-IR")} تا را بار اول درست زدی.`
        }
        ticket={
          done.passed && following
            ? { line: lineOf(lesson), from: newCity ? lesson.city : step.title, to: newCity ? nextLesson.city : following.title }
            : undefined
        }
        accuracy={done.outcome.accuracy}
        xp={done.xp}
        streak={streak(progress, now)}
        weakTopics={done.outcome.weakTopics}
        missed={done.missed}
        next={following && { href: stepHref(following), label: newCity ? `حرکت به سمت درس ${following.lesson.toLocaleString("fa-IR")}` : "ایستگاه بعدی" }}
        skip={exam ? skip : undefined}
        onRetry={() => {
          setDone(null)
          session.again()
        }}
      />
    )
  }
  if (!session.items) return <SessionLoading />
  if (exam && !started) {
    return (
      <SessionNotice
        icon={<StepIcon kind="exam" />}
        title={`آزمون درس ${lesson.n.toLocaleString("fa-IR")}`}
        text={`${session.items.length.toLocaleString("fa-IR")} سؤال از همهٔ درس. با ۸۰٪ جواب درست قبول می‌شوی. اگر نمی‌خواهی آزمون بدهی، می‌توانی از آن بگذری.`}
        actions={
          <div className="flex w-full flex-col gap-2">
            <Button color="primary" fullWidth onClick={() => setStarted(true)}>{session.saved ? "ادامهٔ آزمون" : "شروع آزمون"}</Button>
            <Button variant="outline" fullWidth onClick={skip.onClick}>{skip.label}</Button>
            <Button asChild variant="ghost" fullWidth><Link href="/">برگشت به نقشه</Link></Button>
          </div>
        }
      />
    )
  }
  return <Player key={session.run} items={session.items} saved={session.saved} onSave={session.save} onRestart={session.restart} test={exam} onDone={(o) => void onDone(o)} onExit={() => router.push(step.parts ? stepHref(step) : "/")} />
}
