"use client"

import { type ReactNode, useEffect, useRef, useState } from "react"

import { CheckIcon, MicIcon, PlayIcon, StopIcon, XIcon } from "@/components/icons"
import { AudioButton, ListenPad } from "@/components/learn/audio-button"
import { articleTone, Auto, De, GapSentence, GermanWord, Ipa, isPersian, Rich } from "@/components/learn/text"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { checkTyped, speechScore } from "@/lib/learn/answers"
import { play, stop } from "@/lib/learn/audio"
import { type Heard, listen, record, speechMode } from "@/lib/learn/speech"
import type { Article, Exercise } from "@/lib/learn/types"
import { cn } from "@/lib/utils"

import { Ask, Footer, Screen } from "./frame"
import { useAutoPlay } from "./teaching"

/** `null` means it doesn't count: skipped speaking, or a match with slips.
 * `given`, `line` and `fields` hold the answer itself, to show it again when the learner goes back. */
export type Reply = { ok: boolean | null; title?: string; note?: string; given?: string; line?: number[]; fields?: string[] }
export type Of<T extends Exercise["t"]> = Extract<Exercise, { t: T }>
export type Props<T extends Exercise["t"]> = { item: Of<T>; reply: Reply | null; onReply: (reply: Reply) => void }

type Mark = "correct" | "wrong" | "chosen" | undefined

const markClass: Record<NonNullable<Mark>, string> = {
  correct: "border-success bg-success-subtle text-success-subtle-foreground hover:bg-success-subtle dark:border-success dark:bg-success-subtle",
  wrong: "animate-shake border-destructive bg-destructive-subtle text-destructive-subtle-foreground hover:bg-destructive-subtle dark:border-destructive dark:bg-destructive-subtle",
  chosen: "border-primary bg-primary-subtle text-primary-subtle-foreground hover:bg-primary-subtle dark:border-primary dark:bg-primary-subtle",
}

/** Answer tile. Colour always comes with an icon, so correct and wrong don't rely on it alone. */
function Tile({ mark, className, children, ...props }: { mark?: Mark } & React.ComponentProps<typeof Button>) {
  return (
    <Button
      variant="outline"
      data-tap
      className={cn("h-auto min-h-14 gap-3 rounded-xl px-4 py-3 text-base leading-relaxed whitespace-normal", mark && markClass[mark], className)}
      {...props}
    >
      {children}
      {mark === "correct" && <CheckIcon className="size-5" aria-label="درست" />}
      {mark === "wrong" && <XIcon className="size-5" aria-label="غلط" />}
    </Button>
  )
}

function Prompt({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-2 text-2xl leading-relaxed font-semibold">{children}</div>
}

function useDigits(count: number, enabled: boolean, pick: (index: number) => void) {
  const latest = useRef(pick)
  useEffect(() => {
    latest.current = pick
  })
  useEffect(() => {
    if (!enabled) return
    const onKey = (event: KeyboardEvent) => {
      const index = Number(event.key) - 1
      if (index >= 0 && index < count) latest.current(index)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [count, enabled])
}

export function ChoiceQuestion({ item, reply, onReply }: Props<"choice">) {
  const [picked, setPicked] = useState<string | null>(reply?.given ?? null)
  useAutoPlay(item.audio)
  const answer = (text: string) => {
    if (picked !== null) return
    setPicked(text)
    onReply({ ok: text === item.answer, given: text })
  }
  useDigits(item.options.length, !reply, (i) => answer(item.options[i].text))
  const gap = item.prompt?.includes("___")
  const mark = (text: string): Mark =>
    picked === null ? undefined : text === item.answer ? "correct" : text === picked ? "wrong" : undefined
  return (
    <Screen>
      <Ask><Rich>{item.ask}</Rich></Ask>
      {item.prompt ? (
        <div className="flex flex-col gap-1">
          <Prompt>
            <span className="min-w-0 flex-1">
              {gap ? (
                <GapSentence
                  text={item.prompt}
                  fill={picked ?? undefined}
                  tone={picked === null ? undefined : picked === item.answer ? "success" : "destructive"}
                />
              ) : isPersian(item.prompt) ? (
                item.prompt
              ) : (
                <GermanWord de={item.prompt} />
              )}
            </span>
            {item.audio && <AudioButton clip={item.audio} />}
          </Prompt>
          {item.hint && <p className="text-muted-foreground"><Auto>{item.hint}</Auto></p>}
        </div>
      ) : (
        item.audio && <div className="py-4"><ListenPad clip={item.audio} /></div>
      )}
      <div className={cn("grid gap-3", gap && "grid-cols-2")}>
        {item.options.map((option) => (
          <Tile key={option.text} mark={mark(option.text)} className="justify-between text-start" onClick={() => answer(option.text)}>
            <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
              {isPersian(option.text) ? <span><Rich>{option.text}</Rich></span> : <GermanWord de={option.text} className="text-lg font-medium" />}
              {option.ipa && <Ipa className="text-sm font-normal">{option.ipa}</Ipa>}
            </span>
          </Tile>
        ))}
      </div>
    </Screen>
  )
}

const ARTICLES: { art: Article; gender: string }[] = [
  { art: "der", gender: "مذکر" },
  { art: "die", gender: "مؤنث" },
  { art: "das", gender: "خنثی" },
]

export function ArticleQuestion({ item, reply, onReply }: Props<"article">) {
  const [picked, setPicked] = useState<Article | null>((reply?.given as Article | undefined) ?? null)
  const answer = (art: Article) => {
    if (picked) return
    setPicked(art)
    onReply({ ok: art === item.answer, given: art })
  }
  useDigits(3, !reply, (i) => answer(ARTICLES[i].art))
  return (
    <Screen>
      <Ask>{item.ask}</Ask>
      <div className="flex flex-col items-center gap-2 py-6 text-center">
        <De className="text-3xl leading-snug font-bold">
          <span className={cn("me-2 inline-block min-w-14 border-b-2", picked ? "border-success text-success-subtle-foreground" : "border-input")}>
            {picked ? item.answer : "\u00a0"}
          </span>
          {item.noun}
        </De>
        <p className="text-lg text-muted-foreground">{item.fa}</p>
      </div>
      <div className="grid grid-cols-3 gap-3" dir="ltr">
        {ARTICLES.map(({ art, gender }) => (
          <Tile
            key={art}
            mark={!picked ? undefined : art === item.answer ? "correct" : art === picked ? "wrong" : undefined}
            className={cn("flex-col gap-1 border-transparent dark:border-transparent", !picked && articleTone[art])}
            onClick={() => answer(art)}
          >
            <De className="text-xl font-bold">{art}</De>
            <span className="text-sm font-normal">{gender}</span>
          </Tile>
        ))}
      </div>
    </Screen>
  )
}

export function TypeQuestion({ item, reply, onReply }: Props<"type">) {
  const [value, setValue] = useState(reply?.given ?? "")
  const input = useRef<HTMLInputElement>(null)
  useAutoPlay(item.audio)
  const gap = item.prompt?.includes("___")
  // Bare endings and verb forms have to be exact; words and sentences may hold one typo.
  const lenient = !item.why
  const submit = () => {
    if (reply || !value.trim()) return
    input.current?.blur()
    onReply({ ...checkTyped(value, item.answer, lenient), given: value })
  }
  const insert = (letter: string) => {
    const field = input.current
    const start = field?.selectionStart ?? value.length
    const end = field?.selectionEnd ?? value.length
    setValue(value.slice(0, start) + letter + value.slice(end))
    requestAnimationFrame(() => {
      field?.focus()
      field?.setSelectionRange(start + 1, start + 1)
    })
  }
  return (
    <>
      <Screen>
        <Ask>{item.ask}</Ask>
        {item.prompt ? (
          <div className="flex flex-col gap-1">
            <Prompt>
              <span className="min-w-0 flex-1">
                {gap ? <GapSentence text={item.prompt} fill={value || undefined} /> : isPersian(item.prompt) ? <Rich>{item.prompt}</Rich> : <De>{item.prompt}</De>}
              </span>
            </Prompt>
            {item.hint && <p className="text-muted-foreground"><Auto>{item.hint}</Auto></p>}
          </div>
        ) : (
          item.audio && <ListenPad clip={item.audio} />
        )}
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <Input
            ref={input}
            lang="de"
            dir="ltr"
            aria-label="جواب به آلمانی"
            placeholder="Deutsch …"
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            readOnly={Boolean(reply)}
            aria-invalid={reply?.ok === false || undefined}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
          {!reply && (
            <div className="flex gap-2" dir="ltr">
              {["ä", "ö", "ü", "ß"].map((letter) => (
                <Button
                  key={letter}
                  type="button"
                  variant="flat"
                  className="flex-1"
                  aria-label={`نوشتن حرف ${letter}`}
                  // Keeps the phone keyboard open.
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => insert(letter)}
                >
                  <De className="text-lg">{letter}</De>
                </Button>
              ))}
            </div>
          )}
        </form>
      </Screen>
      {!reply && (
        <Footer>
          <Button color="primary" fullWidth disabled={!value.trim()} onClick={submit}>بررسی</Button>
        </Footer>
      )}
    </>
  )
}

export function OrderQuestion({ item, reply, onReply }: Props<"order">) {
  const [line, setLine] = useState<number[]>(reply?.line ?? [])
  const submit = () => {
    if (reply || line.length === 0) return
    onReply({ ok: line.map((i) => item.tokens[i]).join(" ") === item.answer, line })
  }
  const chip = "h-auto min-h-11 rounded-lg px-4 py-2 text-lg"
  return (
    <>
      <Screen>
        <Ask>{item.ask}</Ask>
        <p className="text-lg leading-relaxed text-muted-foreground"><Rich>{item.fa}</Rich></p>
        <div
          dir="ltr"
          aria-label="جمله‌ای که ساختی"
          role="group"
          className={cn(
            "flex min-h-32 flex-wrap content-start gap-2 rounded-xl border-2 border-dashed border-border p-3",
            reply?.ok === true && "border-success bg-success-subtle",
            reply?.ok === false && "animate-shake border-destructive bg-destructive-subtle",
          )}
        >
          {line.map((i) => (
            <Button key={i} data-tap variant="outline" className={cn(chip, "animate-pop")} onClick={() => !reply && setLine(line.filter((x) => x !== i))}>
              <De>{item.tokens[i]}</De>
            </Button>
          ))}
        </div>
        <div dir="ltr" className="flex flex-wrap justify-center gap-2" role="group" aria-label="کلمه‌ها">
          {item.tokens.map((token, i) =>
            line.includes(i) ? (
              // Keeps the place of a used tile, so the others don't jump.
              <span key={i} aria-hidden className={cn(chip, "border border-border-subtle bg-muted text-muted select-none")}>
                <De className="font-medium">{token}</De>
              </span>
            ) : (
              <Button key={i} data-tap variant="outline" className={chip} onClick={() => !reply && setLine([...line, i])}>
                <De>{token}</De>
              </Button>
            ),
          )}
        </div>
      </Screen>
      {!reply && (
        <Footer>
          <Button color="primary" fullWidth disabled={line.length < item.tokens.length} data-primary onClick={submit}>بررسی</Button>
        </Footer>
      )}
    </>
  )
}

export function MatchQuestion({ item, reply, onReply }: Props<"match">) {
  const { pairs } = item
  // A fixed, simple mix of the right-hand column that never lines up with the left one.
  const right = pairs.map((_, i) => (i * 2 + 1) % (pairs.length % 2 ? pairs.length : pairs.length + 1)).filter((i) => i < pairs.length)
  const [picked, setPicked] = useState<{ side: "de" | "fa"; i: number } | null>(null)
  const [done, setDone] = useState<number[]>(reply ? pairs.map((_, i) => i) : [])
  const [miss, setMiss] = useState<{ de: number; fa: number } | null>(null)
  const slips = useRef(0)

  function pick(side: "de" | "fa", i: number) {
    if (done.includes(i)) return
    setMiss(null)
    if (side === "de") void play(pairs[i].a)
    if (!picked || picked.side === side) return setPicked({ side, i })
    setPicked(null)
    if (picked.i === i) {
      const next = [...done, i]
      setDone(next)
      if (next.length === pairs.length) onReply({ ok: slips.current === 0 ? true : null })
    } else {
      slips.current++
      setMiss(side === "de" ? { de: i, fa: picked.i } : { de: picked.i, fa: i })
    }
  }
  const mark = (side: "de" | "fa", i: number): Mark =>
    done.includes(i) ? "correct" : miss?.[side] === i ? "wrong" : picked?.side === side && picked.i === i ? "chosen" : undefined

  return (
    <Screen>
      <Ask>{item.ask}</Ask>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-3">
          {right.map((i) => (
            <Tile key={i} mark={mark("fa", i)} className="flex-1 px-3" onClick={() => pick("fa", i)}>
              <span><Rich>{pairs[i].fa}</Rich></span>
            </Tile>
          ))}
        </div>
        <div className="flex flex-col gap-3">
          {pairs.map((pair, i) => (
            <Tile key={i} mark={mark("de", i)} className="flex-1 px-3" onClick={() => pick("de", i)}>
              <GermanWord de={pair.de} className="font-semibold" />
            </Tile>
          ))}
        </div>
      </div>
    </Screen>
  )
}

export function SpeakQuestion({ item, reply, onReply }: Props<"speak">) {
  const [phase, setPhase] = useState<"idle" | "listening" | "compare">("idle")
  const [message, setMessage] = useState<string | null>(null)
  const [recording, setRecording] = useState<string | null>(null)
  const tries = useRef(0)
  const stopper = useRef<(() => void) | null>(null)
  // The microphone can still answer after the learner has left this screen.
  const gone = useRef(false)
  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
    }
  }, [])
  useAutoPlay(item.audio)
  useEffect(
    () => () => {
      stopper.current?.()
      if (recording) URL.revokeObjectURL(recording)
    },
    [recording],
  )

  function judge(heard: Heard) {
    if (heard.kind === "blocked") return setMessage("دسترسی به میکروفون بسته است. از تنظیمات مرورگر بازش کن یا این تمرین را رد کن.")
    if (heard.kind === "failed") return setMessage("تشخیص گفتار الان جواب نمی‌دهد. جمله را بلند بگو و رد کن.")
    if (heard.kind === "nothing") return setMessage("چیزی نشنیدم. نزدیک‌تر به گوشی و کمی بلندتر بگو.")
    const best = heard.options.reduce((a, b) => (speechScore(b, item.de) > speechScore(a, item.de) ? b : a))
    const score = speechScore(best, item.de)
    if (score >= 0.75) return onReply({ ok: true, note: score > 0.95 ? "عالی گفتی، کامل فهمیدم." : `شنیدم: {${best}}` })
    tries.current++
    if (tries.current >= 3) return onReply({ ok: null, note: `شنیدم: {${best}}. اشکالی ندارد، بعداً دوباره می‌بینیمش.` })
    setMessage(`شنیدم: {${best}}. یک بار دیگر گوش کن و دوباره بگو.`)
  }

  async function toggle() {
    if (phase === "listening") return stopper.current?.()
    stop()
    setMessage(null)
    const mode = speechMode()
    if (mode === "none") return setMessage("این مرورگر میکروفون را پشتیبانی نمی‌کند. جمله را بلند بگو و رد کن.")
    if (mode === "recognise") {
      const { result, stop: end } = listen()
      stopper.current = end
      setPhase("listening")
      const heard = await result
      if (gone.current) return
      setPhase("idle")
      return judge(heard)
    }
    const session = await record()
    if (gone.current) return session?.stop()
    if (!session) return judge({ kind: "blocked" })
    stopper.current = session.stop
    setPhase("listening")
    const url = await session.result
    if (gone.current) return URL.revokeObjectURL(url)
    setRecording(url)
    setPhase("compare")
  }

  return (
    <>
      <Screen>
        <Ask>{item.ask}</Ask>
        <div className="flex flex-col gap-1">
          <Prompt>
            <GermanWord de={item.de} className="min-w-0 flex-1" />
            <AudioButton clip={item.audio} />
          </Prompt>
          {item.ipa && <Ipa>{item.ipa}</Ipa>}
          <p className="text-muted-foreground"><Rich>{item.fa}</Rich></p>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 py-6 text-center">
          <Button
            size="icon-xl"
            radius="full"
            color={phase === "listening" ? "destructive" : "primary"}
            variant={reply ? "flat" : "default"}
            className={cn("scale-150", phase === "listening" && "animate-pulse")}
            aria-label={phase === "listening" ? "پایان ضبط" : "شروع صحبت"}
            onClick={() => !reply && void toggle()}
          >
            {phase === "listening" ? <StopIcon className="size-6" /> : <MicIcon className="size-6" />}
          </Button>
          <p role="status" className="mt-4 min-h-12 text-muted-foreground">
            {phase === "listening" ? "دارم گوش می‌دم …" : message ? <Rich>{message}</Rich> : phase === "idle" && !reply && "بزن و بگو"}
          </p>
          {phase === "compare" && recording && !reply && (
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="outline" onClick={() => void new Audio(recording).play()}>
                <PlayIcon className="size-5" />
                صدای خودم
              </Button>
              <Button color="primary" onClick={() => onReply({ ok: true })}>شبیه بود</Button>
            </div>
          )}
        </div>
      </Screen>
      {!reply && (
        <Footer>
          <Button variant="ghost" fullWidth onClick={() => { stopper.current?.(); onReply({ ok: null }) }}>
            الان نمی‌تونم حرف بزنم
          </Button>
        </Footer>
      )}
    </>
  )
}
