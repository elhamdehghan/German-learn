"use client"

import { useRouter } from "next/navigation"
import { useCallback, useState } from "react"

import { useNow } from "@/lib/learn/clock"
import { loadVocabulary } from "@/lib/learn/course"
import { applySession, closeDraft, streak } from "@/lib/learn/progress"
import { drillItems, seeded, shuffle, vocabSession } from "@/lib/learn/session"
import { deviceId, getProgress, updateProgress, useProgress } from "@/lib/learn/store"
import { byNeed, drillGrades, newWords, vocabDraft, type VocabMode, wordsOf } from "@/lib/learn/vocab"
import { formatNumber } from "@/lib/persian"

import { SessionLoading, SessionNotice } from "./loading"
import { type Outcome, Player } from "./player"
import { Result } from "./result"
import { useSession } from "./use-session"

const XP: Record<VocabMode, number> = { neu: 15, artikel: 5, plural: 5 }
const TITLE: Record<VocabMode, string> = { neu: "لغت‌های تازه یاد گرفتی", artikel: "دور آرتیکل تمام شد", plural: "دور جمع تمام شد" }

type Done = { outcome: Outcome; missed: { de: string; fa: string }[]; left: number }

export function VocabSession({ n, mode }: { n: number; mode: VocabMode }) {
  const router = useRouter()
  const progress = useProgress()
  const now = useNow()
  const [done, setDone] = useState<Done | null>(null)
  const home = `/words?l=${n}`
  const draftKey = vocabDraft(n, mode)

  const build = useCallback(
    async (seed: number) => {
      const rng = seeded(seed)
      const { lessons, index } = await loadVocabulary()
      const lesson = lessons.find((entry) => entry.n === n)!
      const pool = wordsOf(lesson)
      if (mode === "neu") return vocabSession(newWords(lesson, getProgress()), pool, index, rng)
      return drillItems(mode === "artikel" ? "article" : "plural", byNeed(shuffle(pool, rng), getProgress()), rng)
    },
    [n, mode],
  )
  const session = useSession(draftKey, build)

  if (!progress) return <SessionLoading />
  if (session.failed) return <SessionNotice title="لغت‌ها بارگذاری نشدند" text="اینترنت را بررسی کن و دوباره امتحان کن." href={home} action="برگشت به لغت‌ها" />

  async function onDone(outcome: Outcome) {
    updateProgress((p) =>
      applySession(closeDraft(p, draftKey, Date.now()), {
        accuracy: outcome.accuracy,
        xp: XP[mode],
        words: mode === "neu" ? outcome.words : drillGrades(outcome.words, p),
        now: Date.now(),
        device: deviceId(),
      }),
    )
    const { lessons, all } = await loadVocabulary()
    const missed = all.filter((word) => outcome.missedWords.includes(word.id)).slice(0, 6)
    setDone({ outcome, missed, left: newWords(lessons.find((entry) => entry.n === n)!, getProgress()).length })
  }

  if (done) {
    const more = mode !== "neu" || done.left > 0
    return (
      <Result
        passed
        celebrate={done.outcome.accuracy === 1}
        title={TITLE[mode]}
        text={
          mode === "neu"
            ? "فردا اولین مرورشان است. مرور به‌موقع همان چیزی است که لغت را در حافظه نگه می‌دارد."
            : `${formatNumber(done.outcome.right)} جواب از ${formatNumber(done.outcome.total)} تا را بار اول درست زدی.`
        }
        accuracy={done.outcome.accuracy}
        xp={XP[mode]}
        streak={streak(progress, now)}
        missed={done.missed}
        missedTitle={mode === "neu" ? undefined : "به این‌ها دوباره نگاه کن"}
        back={{ href: home, label: "برگشت به لغت‌ها" }}
        again={more ? { label: mode === "neu" ? "لغت‌های بعدی" : "یک دور دیگر", onClick: () => { setDone(null); session.again() } } : undefined}
      />
    )
  }
  if (!session.items) return <SessionLoading />
  if (session.items.length === 0) {
    return <SessionNotice title="همهٔ لغت‌های این درس را دیده‌ای" text="از اینجا به بعد مرور کار خودش را می‌کند." href={home} action="برگشت به لغت‌ها" />
  }
  return (
    <Player
      key={session.run}
      items={session.items}
      saved={session.saved}
      onSave={session.save}
      onRestart={session.restart}
      onDone={(outcome) => void onDone(outcome)}
      onExit={() => router.push(home)}
    />
  )
}
