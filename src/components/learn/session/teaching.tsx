"use client"

import { useEffect, useRef, useState } from "react"

import { ChatIcon, PlayIcon, QuoteIcon, RefreshIcon } from "@/components/icons"
import { AudioButton } from "@/components/learn/audio-button"
import { GrammarBlocks } from "@/components/learn/grammar-blocks"
import { articleTone, De, GermanWord, Ipa, Rich } from "@/components/learn/text"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { IconTile } from "@/components/ui/list-row"
import { Toggle } from "@/components/ui/toggle"
import { play, stop } from "@/lib/learn/audio"
import type { Article, Dialog, DialogLine, Grammar, Phrase, Sound, Word } from "@/lib/learn/types"
import { formatNumber } from "@/lib/persian"
import { cn } from "@/lib/utils"

import { Ask, Footer, Screen } from "./frame"

const GENDER: Record<Article, string> = { der: "مذکر", die: "مؤنث", das: "خنثی" }

function Continue({ onNext, label = "ادامه" }: { onNext: () => void; label?: string }) {
  return (
    <Footer>
      <Button color="primary" fullWidth data-primary onClick={onNext}>
        {label}
      </Button>
    </Footer>
  )
}

/** Says something once when a screen opens. */
export function useAutoPlay(clip: string | undefined) {
  useEffect(() => {
    if (!clip) return
    const timer = setTimeout(() => void play(clip), 180)
    return () => clearTimeout(timer)
  }, [clip])
}

export function WordScreen({ word, onNext }: { word: Word; onNext: () => void }) {
  useAutoPlay(word.a)
  return (
    <>
      <Screen>
        <Ask>کلمهٔ تازه</Ask>
        <Card className="gap-0 overflow-hidden p-0">
          <div className="flex flex-col items-center gap-4 px-6 py-8 text-center">
            {word.art && (
              <Badge className={articleTone[word.art]}>
                {GENDER[word.art]}
              </Badge>
            )}
            <GermanWord de={word.de} className="text-3xl leading-snug font-bold text-balance" />
            <p className="text-lg text-muted-foreground"><Rich>{word.fa}</Rich></p>
            <AudioButton clip={word.a} label="پخش تلفظ کلمه" />
          </div>
          {word.forms && (
            <div className="flex items-center justify-between gap-3 border-t border-border-subtle px-4 py-2">
              <span className="text-sm text-muted-foreground">{word.art ? "جمع" : "صرف"}</span>
              <span className="flex min-w-0 items-center gap-1">
                <De className="font-medium">{word.forms}</De>
                {word.fa2 && <AudioButton clip={word.fa2} label="پخش این شکل" />}
              </span>
            </div>
          )}
          <div className="flex items-center gap-3 border-t border-border-subtle bg-muted px-4 py-4">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <De className="self-start text-lg leading-snug font-medium">{word.ex}</De>
              <p className="text-sm text-muted-foreground">{word.exFa}</p>
            </div>
            <AudioButton clip={word.ea} label="پخش جملهٔ نمونه" />
          </div>
        </Card>
      </Screen>
      <Continue onNext={onNext} />
    </>
  )
}

export function PhraseScreen({ phrase, onNext }: { phrase: Phrase; onNext: () => void }) {
  useAutoPlay(phrase.a)
  return (
    <>
      <Screen>
        <Ask>آلمانی‌ها این‌طوری می‌گن</Ask>
        <Card className="gap-0 overflow-hidden p-0">
          <div className="flex flex-col items-center gap-4 px-6 py-8 text-center">
            <IconTile tone="violet"><QuoteIcon /></IconTile>
            <De className="text-2xl leading-snug font-bold text-balance">{phrase.de}</De>
            <p className="text-lg text-muted-foreground">{phrase.fa}</p>
            <AudioButton clip={phrase.a} />
          </div>
          <p className="border-t border-border-subtle bg-muted px-4 py-4 leading-relaxed text-muted-foreground">
            <Rich>{phrase.note}</Rich>
          </p>
        </Card>
      </Screen>
      <Continue onNext={onNext} />
    </>
  )
}

export function ExplainScreen({ grammar, onNext }: { grammar: Grammar; onNext: () => void }) {
  return (
    <>
      <Screen>
        <header className="flex flex-col gap-1">
          <Ask><Rich>{grammar.fa}</Rich></Ask>
          <p className="text-muted-foreground"><De>{grammar.de}</De></p>
        </header>
        <GrammarBlocks blocks={grammar.blocks} />
      </Screen>
      <Continue onNext={onNext} label="بریم تمرین" />
    </>
  )
}

export function SoundScreen({ sound, onNext }: { sound: Sound; onNext: () => void }) {
  return (
    <>
      <Screen>
        <header className="flex flex-col gap-1">
          <Ask><De>{sound.title}</De></Ask>
          <p className="leading-relaxed text-muted-foreground"><Rich>{sound.tip}</Rich></p>
        </header>
        <SoundList sound={sound} />
      </Screen>
      <Continue onNext={onNext} label="بریم تمرین" />
    </>
  )
}

export function SoundList({ sound }: { sound: Sound }) {
  return (
    <ul className="divide-y divide-border-subtle rounded-xl border border-border bg-card">
      {sound.items.map((item) => (
        <li key={item.de} className="flex items-center gap-3 py-2 ps-4 pe-2">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="flex flex-wrap items-baseline gap-x-2">
              <GermanWord de={item.de} className="text-lg font-semibold" />
              <Ipa className="text-sm">{item.ipa}</Ipa>
            </span>
            <span className="text-sm text-muted-foreground">{item.fa}</span>
          </span>
          <AudioButton clip={item.a} label="پخش با صدای اول" />
          <AudioButton clip={item.a2} label="پخش با صدای دوم" />
        </li>
      ))}
    </ul>
  )
}

/** Plays a conversation line by line. `onLine` runs when a line appears. */
export function useDialogPlayer(lines: DialogLine[], seen: boolean, onLine?: () => void) {
  const [shown, setShown] = useState(seen ? lines.length : 0)
  const [speaking, setSpeaking] = useState<number | null>(null)
  const run = useRef(0)

  useEffect(
    () => () => {
      run.current++
      stop()
    },
    [],
  )

  async function perform() {
    const mine = ++run.current
    for (let i = 0; i < lines.length; i++) {
      setShown((count) => Math.max(count, i + 1))
      setSpeaking(i)
      onLine?.()
      await play(lines[i].a)
      if (run.current !== mine) return
      await new Promise((resolve) => setTimeout(resolve, 250))
      if (run.current !== mine) return
    }
    setSpeaking(null)
  }

  function showAll() {
    run.current++
    stop()
    setSpeaking(null)
    setShown(lines.length)
  }

  async function single(index: number) {
    const mine = ++run.current
    setShown(lines.length)
    setSpeaking(index)
    await play(lines[index].a)
    if (run.current === mine) setSpeaking(null)
  }

  return { shown, speaking, perform, showAll, single }
}

type DialogLinesProps = { lines: DialogLine[]; shown: number; speaking: number | null; translated: boolean; onPlay: (index: number) => void }

export function DialogLines({ lines, shown, speaking, translated, onPlay }: DialogLinesProps) {
  const names = [...new Set(lines.map((line) => line.name))]
  return (
    <ol className="flex flex-col gap-4" dir="ltr">
      {lines.slice(0, shown).map((line, i) => {
        const mine = names.indexOf(line.name) % 2 === 1
        return (
          <li key={i} className={cn("flex max-w-[85%] animate-screen flex-col gap-1", mine ? "items-end self-end" : "items-start self-start")}>
            <De className="px-1 text-xs text-muted-foreground">{line.name}</De>
            <Button
              variant="ghost"
              aria-label={`پخش جملهٔ ${line.name}`}
              onClick={() => onPlay(i)}
              className={cn(
                "h-auto min-h-11 flex-col gap-1 rounded-xl px-4 py-3 whitespace-normal",
                mine ? "items-end bg-primary-subtle text-primary-subtle-foreground" : "items-start bg-muted text-foreground",
                speaking === i && "ring-2 ring-primary",
              )}
            >
              <De className="text-start text-base leading-relaxed font-medium">{line.de}</De>
              {translated && <span dir="rtl" className="text-start text-sm leading-relaxed font-normal">{line.fa}</span>}
            </Button>
          </li>
        )
      })}
    </ol>
  )
}

/** `seen`: opened again with "back", so the whole conversation is there at once. */
export function DialogScreen({ dialog, seen, onNext }: { dialog: Dialog; seen: boolean; onNext: () => void }) {
  const { lines } = dialog
  const end = useRef<HTMLDivElement>(null)
  const { shown, speaking, perform, showAll, single } = useDialogPlayer(lines, seen, () =>
    requestAnimationFrame(() => end.current?.scrollIntoView({ block: "end", behavior: "smooth" })),
  )
  const [translated, setTranslated] = useState(false)
  const names = [...new Set(lines.map((line) => line.name))]
  const finished = shown === lines.length && speaking === null

  return (
    <>
      <Screen>
        <header className="flex flex-col gap-1">
          <Ask>{dialog.title}</Ask>
          <p className="text-muted-foreground"><Rich>{dialog.scene}</Rich></p>
        </header>
        {shown === 0 && (
          <Card className="my-auto items-center gap-4 px-6 py-8 text-center">
            <IconTile size="lg" tone="primary"><ChatIcon /></IconTile>
            <p className="flex flex-wrap justify-center gap-x-2 text-xl font-bold">
              {names.map((name, i) => (
                <span key={name}>{i > 0 && "و "}<De>{name}</De></span>
              ))}
            </p>
            <p className="leading-relaxed text-muted-foreground">
              {formatNumber(lines.length)} جمله با سرعت طبیعی. بار اول فقط گوش کن؛ ترجمه را بعداً روشن می‌کنی.
            </p>
          </Card>
        )}
        {shown > 0 && (
          <div className="flex justify-end">
            <Toggle size="sm" variant="outline" pressed={translated} onPressedChange={setTranslated}>
              ترجمه
            </Toggle>
          </div>
        )}
        <DialogLines lines={lines} shown={shown} speaking={speaking} translated={translated} onPlay={(i) => void single(i)} />
        <div ref={end} className="scroll-mb-32" />
      </Screen>
      <Footer>
        {shown === 0 ? (
          <Button color="primary" fullWidth data-primary onClick={() => void perform()}>
            <PlayIcon className="size-5" />
            شروع گفت‌وگو
          </Button>
        ) : finished ? (
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => void perform()}>
              <RefreshIcon className="size-5" />
              دوباره
            </Button>
            <Button color="primary" className="flex-1" data-primary onClick={onNext}>
              ادامه
            </Button>
          </div>
        ) : (
          <Button variant="outline" fullWidth data-primary onClick={showAll}>
            نمایش همهٔ گفت‌وگو
          </Button>
        )}
      </Footer>
    </>
  )
}

