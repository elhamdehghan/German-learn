"use client"

import { useEffect, useRef, useState } from "react"

import { CheckCircleIcon, ChevronStartIcon, CircleXIcon, InfoIcon, XIcon } from "@/components/icons"
import { AudioButton } from "@/components/learn/audio-button"
import { Auto, Rich } from "@/components/learn/text"
import { Button } from "@/components/ui/button"
import { ControlSizeProvider } from "@/components/ui/control-size"
import { Progress } from "@/components/ui/progress"
import { chime, play, preload, stop, unlockAudio } from "@/lib/learn/audio"
import { clipsOf, isTeaching } from "@/lib/learn/session"
import type { Draft } from "@/lib/learn/progress"
import type { Exercise, Item, Reply } from "@/lib/learn/types"

import { Footer } from "./frame"
import {
  ArticleQuestion,
  ChoiceQuestion,
  MatchQuestion,
  OrderQuestion,
  SpeakQuestion,
  TypeQuestion,
} from "./questions"
import { FormQuestion } from "./form-question"
import { DialogScreen, ExplainScreen, PhraseScreen, SoundScreen, WordScreen } from "./teaching"

export type Outcome = {
  /** Share of questions answered right the first time, 0..1. */
  accuracy: number
  right: number
  total: number
  words: Record<string, boolean>
  /** Grammar topics with at least one wrong answer. */
  weakTopics: string[]
  missedWords: string[]
}

type PlayerProps = {
  items: Item[]
  /** Tests ask every question once; lessons bring missed ones back at the end. */
  test?: boolean
  /** Where this session was left, to go on from there. */
  saved?: Draft
  onSave: (state: Pick<Draft, "queue" | "reached" | "replies">) => void
  onRestart: () => void
  onDone: (outcome: Outcome) => void
  onExit: () => void
}

/** A missed question comes back twice at most; after that the word waits for the next review. */
const RETURNS = 2

const PRAISE = ["آفرین!", "عالی بود!", "درسته!", "همینه!", "دقیقاً!"]

export function Player({ items, test = false, saved, onSave, onRestart, onDone, onExit }: PlayerProps) {
  const [queue, setQueue] = useState(() => saved?.queue ?? items.map((_, i) => i))
  // The screen on show, and the furthest one opened so far; "back" only moves the first.
  const [position, setPosition] = useState(saved?.reached ?? 0)
  const [reached, setReached] = useState(saved?.reached ?? 0)
  // By position, so an answered question comes back with its answer and can't be answered again.
  const [replies, setReplies] = useState<Record<number, Reply>>(saved?.replies ?? {})
  const opened = useRef(replies)
  const index = queue[position]
  const item = items[index]
  const reply = replies[position] ?? null
  const repeat = position >= items.length

  // Every step is kept, so closing the app at any moment loses nothing.
  useEffect(() => {
    if (reached > (saved?.reached ?? 0) || replies !== opened.current) onSave({ queue, reached, replies })
  }, [queue, reached, replies, saved, onSave])

  useEffect(() => {
    void preload(queue.slice(position, position + 6).flatMap((i) => clipsOf(items[i])))
  }, [items, queue, position])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [position])

  useEffect(() => {
    window.addEventListener("pointerdown", unlockAudio, { once: true })
    return () => {
      window.removeEventListener("pointerdown", unlockAudio)
      stop()
    }
  }, [])

  // Enter presses the main button, so a laptop never needs the mouse.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.repeat || event.defaultPrevented) return
      if (event.target instanceof HTMLElement && event.target.closest("button, a, input, [role=alertdialog]")) return
      document.querySelector<HTMLButtonElement>("[data-primary]:not(:disabled)")?.click()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  function onReply(next: Reply) {
    if (reply) return
    setReplies((all) => ({ ...all, [position]: next }))
    if (next.ok === false) {
      if (!test) setQueue((q) => (q.filter((i) => i === index).length > RETURNS ? q : [...q, index]))
      chime("bad")
    } else if (next.ok) chime("good")
    if (!isTeaching(item) && "reveal" in item && item.reveal) {
      const clip = item.reveal
      setTimeout(() => void play(clip), 350)
    }
  }

  function next() {
    stop()
    if (position + 1 < queue.length) {
      setPosition(position + 1)
      setReached(Math.max(reached, position + 1))
      return
    }
    onDone(score(items, firstAnswers(queue, replies)))
  }

  function back() {
    stop()
    setPosition(position - 1)
  }

  const shared = { reply, onReply }
  // The same question can come back later, so the key holds the position too.
  const key = `${position}`

  return (
    <ControlSizeProvider size="xl" asChild>
      <div className="flex min-h-dvh flex-col bg-background">
        <header className="sticky top-0 z-10 bg-background pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex h-14 w-full max-w-xl items-center gap-3 px-2">
            <Button size="icon-lg" variant="ghost" aria-label="برگشت به صفحهٔ قبل" disabled={position === 0} onClick={back}>
              <ChevronStartIcon className="size-6" />
            </Button>
            <Progress
              aria-label="پیشرفت تمرین"
              className="flex-1"
              color="primary"
              size="lg"
              value={position + (reply ? 1 : 0)}
              max={queue.length}
            />
            <Button size="icon-lg" variant="ghost" aria-label="بستن تمرین" onClick={onExit}>
              <XIcon className="size-6" />
            </Button>
          </div>
        </header>
        <div key={key} className="flex flex-1 animate-screen flex-col">
          {saved && position === saved.reached && (
            <div className="mx-auto flex w-full max-w-xl items-center justify-between gap-3 px-4">
              <p className="text-sm font-medium text-muted-foreground">از همان‌جا که مانده بودی ادامه بده</p>
              <Button variant="ghost" color="primary" onClick={onRestart}>از اول</Button>
            </div>
          )}
          {repeat && !reply && (
            <p className="mx-auto w-full max-w-xl px-4 text-sm font-medium text-warning-subtle-foreground">یک بار دیگه، این‌بار درستش کن</p>
          )}
          {item.t === "word" && <WordScreen word={item.word} clue={item.clue} onNext={next} />}
          {item.t === "phrase" && <PhraseScreen phrase={item.phrase} onNext={next} />}
          {item.t === "explain" && <ExplainScreen grammar={item.grammar} onNext={next} />}
          {item.t === "dialog" && <DialogScreen dialog={item.dialog} seen={position < reached} onNext={next} />}
          {item.t === "sound" && <SoundScreen sound={item.sound} onNext={next} />}
          {item.t === "choice" && <ChoiceQuestion item={item} {...shared} />}
          {item.t === "article" && <ArticleQuestion item={item} {...shared} />}
          {item.t === "type" && <TypeQuestion item={item} {...shared} />}
          {item.t === "order" && <OrderQuestion item={item} {...shared} />}
          {item.t === "match" && <MatchQuestion item={item} {...shared} />}
          {item.t === "form" && <FormQuestion item={item} {...shared} />}
          {item.t === "speak" && <SpeakQuestion item={item} {...shared} />}
        </div>
        {reply && !isTeaching(item) && <Feedback item={item as Exercise} reply={reply} praise={PRAISE[position % PRAISE.length]} onNext={next} />}
      </div>
    </ControlSizeProvider>
  )
}

function Feedback({ item, reply, praise, onNext }: { item: Exercise; reply: Reply; praise: string; onNext: () => void }) {
  const tone = reply.ok === null ? "neutral" : reply.ok ? "success" : "destructive"
  const Icon = reply.ok === null ? InfoIcon : reply.ok ? CheckCircleIcon : CircleXIcon
  const solution = solutionOf(item)
  const clip = "reveal" in item ? item.reveal : "audio" in item ? item.audio : undefined
  const why = "why" in item ? item.why : undefined
  return (
    <Footer tone={tone}>
      <div role="status" className="flex items-start gap-3">
        <Icon className="mt-0.5 size-6 shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col gap-1 [&_bdi]:text-current [&_strong]:text-current">
          <p className="text-lg leading-snug font-bold">{reply.title ? reply.title : reply.ok === null ? "باشه، بریم بعدی" : reply.ok ? praise : "این دفعه نشد"}</p>
          {reply.note && <p className="leading-relaxed"><Rich>{reply.note}</Rich></p>}
          {solution && (reply.ok === false || item.t === "choice") && !(reply.note && item.t === "type") && (
            <p className="leading-relaxed">
              {reply.ok === false && "جواب درست: "}
              <Auto>{solution}</Auto>
            </p>
          )}
          {why && <p className="leading-relaxed"><Rich>{why}</Rich></p>}
        </div>
        {clip && <AudioButton clip={clip} label="پخش دوبارهٔ صدا" className="text-current" />}
      </div>
      <Button color={reply.ok === false ? "destructive" : reply.ok ? "success" : "primary"} fullWidth autoFocus data-primary onClick={onNext}>
        ادامه
      </Button>
    </Footer>
  )
}

function solutionOf(item: Exercise): string | undefined {
  switch (item.t) {
    case "choice":
      return item.solution ?? item.answer
    case "type":
      return item.solution ?? item.answer
    case "article":
      return `${item.answer} ${item.noun}`
    case "order":
      return item.answer
    default:
      return undefined
  }
}

/** First answer per question; repeats don't change the score. */
function firstAnswers(queue: number[], replies: Record<number, Reply>): Map<number, boolean | null> {
  const first = new Map<number, boolean | null>()
  queue.forEach((index, position) => {
    const reply = replies[position]
    if (reply && !first.has(index)) first.set(index, reply.ok)
  })
  return first
}

function score(items: Item[], first: Map<number, boolean | null>): Outcome {
  const words: Record<string, boolean> = {}
  const weakTopics = new Set<string>()
  let right = 0
  let total = 0
  for (const [i, ok] of first) {
    const item = items[i]
    if (ok === null || isTeaching(item)) continue
    total++
    if (ok) right++
    if ("wordId" in item && item.wordId) words[item.wordId] = (words[item.wordId] ?? true) && ok
    if ("topic" in item && item.topic && !ok) weakTopics.add(item.topic)
  }
  return {
    accuracy: total ? right / total : 1,
    right,
    total,
    words,
    weakTopics: [...weakTopics],
    missedWords: Object.keys(words).filter((id) => !words[id]),
  }
}
