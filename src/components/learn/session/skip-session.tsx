"use client"

import { useRouter } from "next/navigation"
import { useCallback, useState } from "react"

import { useNow } from "@/lib/learn/clock"
import { lessonHref, lessonOutline, lineOf, loadLesson, outline } from "@/lib/learn/course"
import { applySession, applySkip, closeDraft, isLessonDone, streak } from "@/lib/learn/progress"
import { examItems, seeded } from "@/lib/learn/session"
import { deviceId, getProgress, updateProgress, useProgress } from "@/lib/learn/store"

import { SessionLoading, SessionNotice } from "./loading"
import { type Outcome, Player } from "./player"
import { Result } from "./result"
import { useSession } from "./use-session"

export function SkipSession({ target }: { target: number }) {
  const router = useRouter()
  const progress = useProgress()
  const now = useNow()
  const lesson = lessonOutline(target)!
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const draftKey = `sprung.${target}`
  const build = useCallback(
    async (seed: number) => {
      const open = outline.filter((l) => l.n < target && !isLessonDone(getProgress(), l.n))
      const lessons = await Promise.all(open.map((l) => loadLesson(l.n)))
      return lessons.length ? examItems(lessons, 20, seeded(seed)) : []
    },
    [target],
  )
  const session = useSession(draftKey, build)

  if (!progress) return <SessionLoading />
  if (session.failed) return <SessionNotice title="آزمون بارگذاری نشد" text="اینترنت را بررسی کن و دوباره امتحان کن." />
  if (outcome) {
    const passed = outcome.accuracy >= 0.8
    return (
      <Result
        passed={passed}
        celebrate
        title={passed ? "پرش موفق!" : "این بار نشد"}
        text={passed ? `درس‌های قبل باز شدند و حالا در {${lesson.city}} هستی.` : "برای پرش ۸۰٪ جواب درست لازم است. می‌توانی دوباره امتحان کنی یا به ترتیب جلو بروی."}
        ticket={passed ? { line: lineOf(lesson), from: "آزمون پرش", to: lesson.city } : undefined}
        accuracy={outcome.accuracy}
        xp={passed ? 20 : 5}
        streak={streak(progress, now)}
        weakTopics={outcome.weakTopics}
        next={{ href: lessonHref(target), label: `شروع درس ${target.toLocaleString("fa-IR")}` }}
        onRetry={() => {
          setOutcome(null)
          session.again()
        }}
      />
    )
  }
  if (!session.items) return <SessionLoading />
  if (session.items.length === 0) {
    return <SessionNotice title="این درس همین حالا باز است" text="لازم نیست آزمون پرش بدهی." href={lessonHref(target)} action="برو به درس" />
  }

  function onDone(result: Outcome) {
    const passed = result.accuracy >= 0.8
    updateProgress((p) => {
      const at = Date.now()
      const next = applySession(closeDraft(p, draftKey, at), { accuracy: result.accuracy, xp: passed ? 20 : 5, words: result.words, now: at, device: deviceId() })
      return passed ? applySkip(next, target, at) : next
    })
    setOutcome(result)
  }

  return <Player key={session.run} items={session.items} saved={session.saved} onSave={session.save} onRestart={session.restart} test onDone={onDone} onExit={() => router.push("/")} />
}
