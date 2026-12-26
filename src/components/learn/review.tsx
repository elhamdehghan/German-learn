"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { BadgeStarIcon, ClockIcon, RefreshIcon, SparklesIcon } from "@/components/icons"
import { AudioButton } from "@/components/learn/audio-button"
import { Stats } from "@/components/learn/stats"
import { De, GermanWord, Rich } from "@/components/learn/text"
import { Button } from "@/components/ui/button"
import { EmptyState, EmptyStateActions, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { useNow } from "@/lib/learn/clock"
import { type DictionaryWord, loadDictionary, loadVocabulary, stepHref, type Vocabulary } from "@/lib/learn/course"
import { currentStep, dueWords, weakWords } from "@/lib/learn/progress"
import { useProgress } from "@/lib/learn/store"
import type { Word } from "@/lib/learn/types"
import { formatNumber } from "@/lib/persian"

export function useDictionary() {
  const [words, setWords] = useState<DictionaryWord[] | null>(null)
  useEffect(() => {
    let alive = true
    loadDictionary().then((list) => alive && setWords(list)).catch(() => {})
    return () => {
      alive = false
    }
  }, [])
  return words
}

export function useVocabulary() {
  const [vocabulary, setVocabulary] = useState<Vocabulary | null>(null)
  useEffect(() => {
    let alive = true
    loadVocabulary().then((data) => alive && setVocabulary(data)).catch(() => {})
    return () => {
      alive = false
    }
  }, [])
  return vocabulary
}

export function Review() {
  const progress = useProgress()
  const now = useNow()
  const dictionary = useDictionary()
  const title = <h1 className="text-2xl leading-snug font-bold">مرور</h1>

  if (!progress) {
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pt-2">
        {title}
        <Skeleton className="h-40 rounded-xl" />
      </main>
    )
  }

  const states = Object.values(progress.words)
  const due = dueWords(progress, now).length
  const weak = weakWords(progress).slice(0, 12)
  const step = currentStep(progress)

  if (states.length === 0) {
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pt-2">
        {title}
        <EmptyState>
          <EmptyStateIcon><RefreshIcon /></EmptyStateIcon>
          <EmptyStateTitle>هنوز کلمه‌ای نداری</EmptyStateTitle>
          <EmptyStateDescription>هر کلمه‌ای که در درس‌ها یاد بگیری، چند روز بعد دقیقاً وقتی که داری فراموشش می‌کنی اینجا برمی‌گردد.</EmptyStateDescription>
          <EmptyStateActions>
            <Button asChild color="primary">
              <Link href={step ? stepHref(step) : "/"}>برو به درس</Link>
            </Button>
          </EmptyStateActions>
        </EmptyState>
      </main>
    )
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 pt-2">
      <section className="flex flex-col gap-4">
        {title}
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-card">
          <p className="text-lg leading-relaxed font-semibold">
            {due ? `${formatNumber(due)} کلمه آمادهٔ مرور است` : "برای امروز کلمه‌ای نمانده"}
          </p>
          <p className="leading-relaxed text-muted-foreground">
            {due ? "هر بار ۱۵ کلمه، حدود سه دقیقه." : "اگر باز هم می‌خواهی، یک دور تمرین آزاد با کلمه‌های سخت‌تر بزن."}
          </p>
          <Button asChild color="primary" variant={due ? "default" : "flat"} fullWidth>
            <Link href="/wiederholen">{due ? "شروع مرور" : "تمرین آزاد"}</Link>
          </Button>
        </div>
        <Stats
          label="وضعیت کلمه‌ها"
          items={[
            { label: "تازه", value: formatNumber(states.filter((w) => w.b < 3).length), icon: <SparklesIcon /> },
            { label: "دارد جا می‌افتد", value: formatNumber(states.filter((w) => w.b >= 3 && w.b < 5).length), icon: <ClockIcon /> },
            { label: "بلدی", value: formatNumber(states.filter((w) => w.b >= 5).length), icon: <BadgeStarIcon /> },
          ]}
        />
      </section>
      {weak.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">کلمه‌های سمج</h2>
          <p className="text-sm text-muted-foreground">این‌ها را بیشتر از بقیه اشتباه زدی.</p>
          {dictionary ? (
            <WordList words={weak.flatMap((id) => dictionary.find((word) => word.id === id) ?? [])} />
          ) : (
            <Skeleton className="h-48 rounded-xl" />
          )}
        </section>
      )}
    </main>
  )
}

/** `examples` adds the sample sentence of each word, for the page that teaches them. */
export function WordList({ words, examples = false }: { words: Word[]; examples?: boolean }) {
  return (
    <ul className="divide-y divide-border-subtle rounded-xl border border-border bg-card">
      {words.map((word) => (
        <li key={word.id} className="flex flex-col py-2 ps-4 pe-2">
          <div className="flex items-center gap-3">
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex flex-wrap items-baseline gap-x-2">
                <GermanWord de={word.de} className="font-semibold" />
                {word.forms && <bdi lang="de" dir="ltr" className="text-sm text-muted-foreground">{word.forms}</bdi>}
              </span>
              <span className="text-sm text-muted-foreground"><Rich>{word.fa}</Rich></span>
            </span>
            <AudioButton clip={word.a} />
          </div>
          {examples && (
            <div className="flex items-center gap-3">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 border-s-2 border-border ps-3">
                <De className="self-start leading-snug">{word.ex}</De>
                <p className="text-sm text-muted-foreground">{word.exFa}</p>
              </div>
              <AudioButton clip={word.ea} label="پخش جملهٔ نمونه" />
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
