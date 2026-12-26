"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { useNow } from "@/lib/learn/clock"
import { lessonHref, loadDictionary } from "@/lib/learn/course"
import { applySession, closeDraft, dueWords, streak, weakWords } from "@/lib/learn/progress"
import { match, reviewItems, seeded, shuffle } from "@/lib/learn/session"
import { deviceId, getProgress, updateProgress, useProgress } from "@/lib/learn/store"

import { SessionLoading, SessionNotice } from "./loading"
import { type Outcome, Player } from "./player"
import { Result } from "./result"
import { useSession } from "./use-session"

const SIZE = 15
/** Only picked up within a day; after that other words are due. */
const DRAFT = "review"

async function build(seed: number) {
  const rng = seeded(seed)
  const progress = getProgress()
  // Due words first, then the ones that went wrong, then anything already met.
  const ids = [...new Set([...dueWords(progress, Date.now()), ...weakWords(progress), ...shuffle(Object.keys(progress.words), rng)])].slice(0, SIZE)
  if (ids.length === 0) return []
  const dictionary = await loadDictionary()
  const byId = new Map(dictionary.map((word) => [word.id, word]))
  const chosen = ids.flatMap((id) => {
    const word = byId.get(id)
    return word ? [{ word, box: progress.words[id].b }] : []
  })
  const lessons = new Set(chosen.map(({ word }) => word.n))
  const pool = dictionary.filter((word) => lessons.has(word.n))
  const items = reviewItems(chosen, pool, rng)
  const seen = new Set<string>()
  const pairs = chosen.map((c) => c.word).filter((w) => !seen.has(w.fa) && Boolean(seen.add(w.fa))).slice(0, 5)
  return pairs.length === 5 ? [match(pairs), ...items] : items
}

export function ReviewSession() {
  const router = useRouter()
  const progress = useProgress()
  const now = useNow()
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const session = useSession(DRAFT, build, 1)

  if (!progress) return <SessionLoading />
  if (session.failed) return <SessionNotice title="مرور بارگذاری نشد" text="اینترنت را بررسی کن و دوباره امتحان کن." />
  if (outcome) {
    const left = dueWords(progress, now).length
    return (
      <Result
        passed
        celebrate={outcome.accuracy === 1}
        title="مرور امروز ثبت شد"
        text={left ? `هنوز ${left.toLocaleString("fa-IR")} کلمهٔ دیگر منتظرند.` : "کلمه‌ها درست وقتی که داری فراموششان می‌کنی دوباره سراغت می‌آیند."}
        accuracy={outcome.accuracy}
        xp={10}
        streak={streak(progress, now)}
        next={left ? { href: "/review", label: "ادامهٔ مرور" } : undefined}
      />
    )
  }
  if (!session.items) return <SessionLoading />
  if (session.items.length === 0) {
    return <SessionNotice title="هنوز کلمه‌ای برای مرور نداری" text="اولین درس را تمام کن تا کلمه‌هایش اینجا بیایند." href={lessonHref(1)} action="شروع درس اول" />
  }
  return (
    <Player
      key={session.run}
      items={session.items}
      saved={session.saved}
      onSave={session.save}
      onRestart={session.restart}
      onExit={() => router.push("/review")}
      onDone={(result) => {
        updateProgress((p) => applySession(closeDraft(p, DRAFT, Date.now()), { accuracy: result.accuracy, xp: 10, words: result.words, now: Date.now(), device: deviceId() }))
        setOutcome(result)
      }}
    />
  )
}
