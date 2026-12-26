"use client"

import Link from "next/link"
import { type ReactNode, useState } from "react"

import { CheckCircleIcon, ChevronStartIcon, PlayIcon, StopIcon } from "@/components/icons"
import { AudioButton } from "@/components/learn/audio-button"
import { GrammarBlocks } from "@/components/learn/grammar-blocks"
import { WordList } from "@/components/learn/review"
import { Footer, Screen } from "@/components/learn/session/frame"
import { SessionNotice } from "@/components/learn/session/loading"
import { DialogLines, SoundList, useDialogPlayer } from "@/components/learn/session/teaching"
import { De, Rich } from "@/components/learn/text"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ControlSizeProvider } from "@/components/ui/control-size"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Toggle } from "@/components/ui/toggle"
import { practiceHref } from "@/lib/learn/course"
import { useNow } from "@/lib/learn/clock"
import { isStepDone, isStepOpen, openDraft } from "@/lib/learn/progress"
import { useProgress } from "@/lib/learn/store"
import type { Dialog, Form, Lesson, Phrase, Step } from "@/lib/learn/types"
import { formatNumber } from "@/lib/persian"

type Tab = { key: string; label: string; content: ReactNode }

/** One tab per kind of content; grammar topics share a single page. */
function tabsOf(lesson: Lesson, parts: readonly string[]): Tab[] {
  const tabs: Tab[] = []
  const topics = lesson.grammar.filter((_, i) => parts.includes(`g${i}`))
  for (const key of parts) {
    const group = key.startsWith("w") ? lesson.words[Number(key.slice(1))] : undefined
    if (group) tabs.push({ key, label: group.title, content: <WordList words={group.items} examples /> })
    if (key.startsWith("g") && !tabs.some((tab) => tab.key === "g")) {
      tabs.push({
        key: "g",
        label: "قاعده‌ها",
        content: (
          <div className="flex flex-col gap-10">
            {topics.map((topic) => (
              <section key={topic.de} className="flex flex-col gap-4">
                <h2 className="text-lg leading-snug font-bold"><Rich>{topic.fa}</Rich></h2>
                <GrammarBlocks blocks={topic.blocks} />
              </section>
            ))}
          </div>
        ),
      })
    }
    if (key === "d") tabs.push({ key, label: "گفت‌وگو", content: <Conversation dialog={lesson.dialog} /> })
    if (key === "a") tabs.push({ key, label: "اصطلاح‌ها", content: <PhraseList phrases={lesson.alltag} /> })
    if (key === "f" && lesson.form) tabs.push({ key, label: "فرم نمونه", content: <SampleForm form={lesson.form} /> })
    if (key === "s") {
      tabs.push({
        key,
        label: "تلفظ",
        content: (
          <div className="flex flex-col gap-4">
            <h2 className="text-lg leading-snug font-bold"><De>{lesson.sound.title}</De></h2>
            <p className="leading-loose text-muted-foreground"><Rich>{lesson.sound.tip}</Rich></p>
            <SoundList sound={lesson.sound} />
          </div>
        ),
      })
    }
  }
  return tabs
}

/** Everything a section teaches on one page, with its practice always one tap away. */
export function SectionPage({ lesson, step }: { lesson: Lesson; step: Step }) {
  const progress = useProgress()
  const now = useNow()
  const parts = step.parts ?? []
  const tabs = tabsOf(lesson, parts)
  const words = lesson.words.filter((_, i) => parts.includes(`w${i}`)).flatMap((group) => group.items)

  if (progress && !isStepOpen(progress, step.id)) {
    return <SessionNotice title="این درس هنوز بسته است" text="اول آزمون درس قبل را قبول شو، یا از نقشه آزمون پرش بده." />
  }
  const done = progress !== null && isStepDone(progress, step.id)
  const draft = progress && openDraft(progress, step.id, now)
  const practised = progress ? words.filter((word) => progress.words[word.id]).length : 0

  return (
    <ControlSizeProvider size="xl" asChild>
      <div className="flex min-h-dvh flex-col bg-background">
        <header className="sticky top-0 z-10 bg-background pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex h-14 w-full max-w-xl items-center gap-2 px-2">
            <Button asChild size="icon-lg" variant="ghost" aria-label="برگشت به نقشه">
              <Link href="/"><ChevronStartIcon className="size-6" /></Link>
            </Button>
            <p className="text-sm text-muted-foreground">
              درس {formatNumber(lesson.n)}، بخش {formatNumber(step.index + 1)} از {formatNumber(lesson.sections?.length ?? 1)}
            </p>
          </div>
        </header>
        <Screen className="pt-2">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl leading-snug font-bold">{step.title}</h1>
            {step.goal && <p className="leading-relaxed text-muted-foreground"><Rich>{step.goal}</Rich></p>}
          </div>
          {tabs.length === 1 ? (
            tabs[0].content
          ) : (
            <Tabs defaultValue={tabs[0]?.key} className="gap-5">
              <TabsList className="w-full">
                {tabs.map((tab) => <TabsTrigger key={tab.key} value={tab.key} className="flex-1">{tab.label}</TabsTrigger>)}
              </TabsList>
              {tabs.map((tab) => <TabsContent key={tab.key} value={tab.key}>{tab.content}</TabsContent>)}
            </Tabs>
          )}
        </Screen>
        <Footer>
          {(done || practised > 0) && (
            <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              {done && <CheckCircleIcon className="size-5 text-success-subtle-foreground" />}
              {done && "این بخش را تمرین کرده‌ای"}
              {done && practised > 0 && "، "}
              {practised > 0 && `${formatNumber(practised)} از ${formatNumber(words.length)} کلمه`}
            </p>
          )}
          <Button asChild color="primary" fullWidth>
            <Link href={practiceHref(step)}>
              {draft ? "ادامهٔ تمرین" : step.kind === "form" ? "تمرین کن و فرم را پر کن" : done ? "یک دور تمرین دیگر" : "شروع تمرین"}
            </Link>
          </Button>
        </Footer>
      </div>
    </ControlSizeProvider>
  )
}

function Conversation({ dialog }: { dialog: Dialog }) {
  const { shown, speaking, perform, showAll, single } = useDialogPlayer(dialog.lines, true)
  const [translated, setTranslated] = useState(false)
  const playing = speaking !== null
  return (
    <div className="flex flex-col gap-5">
      <p className="leading-relaxed text-muted-foreground"><Rich>{dialog.scene}</Rich></p>
      <ControlSizeProvider size="lg" asChild>
        <div className="flex items-center justify-between gap-3">
          <Button variant="flat" color="primary" onClick={() => (playing ? showAll() : void perform())}>
            {playing ? <StopIcon className="size-5" /> : <PlayIcon className="size-5" />}
            {playing ? "توقف" : "پخش کل گفت‌وگو"}
          </Button>
          <Toggle variant="outline" pressed={translated} onPressedChange={setTranslated}>ترجمه</Toggle>
        </div>
      </ControlSizeProvider>
      <DialogLines lines={dialog.lines} shown={shown} speaking={speaking} translated={translated} onPlay={(i) => void single(i)} />
    </div>
  )
}

function PhraseList({ phrases }: { phrases: Phrase[] }) {
  return (
    <ul className="divide-y divide-border-subtle rounded-xl border border-border bg-card">
      {phrases.map((phrase) => (
        <li key={phrase.de} className="flex items-start gap-3 py-3 ps-4 pe-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <De className="self-start text-lg leading-snug font-semibold">{phrase.de}</De>
            <p>{phrase.fa}</p>
            <p className="text-sm leading-relaxed text-muted-foreground"><Rich>{phrase.note}</Rich></p>
          </div>
          <AudioButton clip={phrase.a} />
        </li>
      ))}
    </ul>
  )
}

/** A form that is already filled in, next to the words it was filled in from. */
function SampleForm({ form }: { form: Form }) {
  const [person] = form.people
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 rounded-xl bg-primary-subtle p-4 text-primary-subtle-foreground">
        <De className="text-lg leading-relaxed font-medium">{person.text}</De>
        <p className="text-sm leading-relaxed"><Rich>{person.fa}</Rich></p>
      </div>
      <Card className="gap-0 overflow-hidden p-0">
        <div className="flex flex-col gap-1 border-b border-border-subtle bg-muted p-4 text-center">
          <h2 className="text-xl leading-snug font-bold"><De>{form.de}</De></h2>
          <p className="text-sm text-muted-foreground">{form.fa}</p>
        </div>
        <dl dir="ltr" className="divide-y divide-border-subtle">
          {form.labels.map((field, i) => (
            <div key={field.de} className="flex items-center justify-between gap-4 px-4 py-3">
              <dt className="flex shrink-0 flex-col items-start">
                <De className="text-sm font-medium">{field.de}</De>
                <span dir="rtl" className="text-xs text-muted-foreground">{field.fa}</span>
              </dt>
              <dd className="min-w-0 text-end text-lg font-semibold break-words"><De>{person.values[i]}</De></dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  )
}
