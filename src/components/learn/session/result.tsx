"use client"

import Link from "next/link"
import { useEffect } from "react"

import { BoltIcon, CheckCircleIcon, FlameIcon, RefreshIcon, TrainIcon } from "@/components/icons"
import { TrophyIcon } from "@/components/learn/icons"
import { Stats } from "@/components/learn/stats"
import { De, GermanWord, Rich } from "@/components/learn/text"
import { Button } from "@/components/ui/button"
import { ControlSizeProvider } from "@/components/ui/control-size"
import { IconTile } from "@/components/ui/list-row"
import { chime } from "@/lib/learn/audio"
import { formatNumber, formatPercent } from "@/lib/persian"

export type ResultProps = {
  passed: boolean
  title: string
  text: string
  /** Shown as a stamped ticket: where the learner is and what comes next. */
  ticket?: { line: string; from: string; to: string }
  accuracy: number
  xp: number
  streak: number
  weakTopics?: string[]
  missed?: { de: string; fa: string }[]
  missedTitle?: string
  /** Starts another round without leaving. */
  again?: { label: string; onClick: () => void }
  next?: { href: string; label: string }
  onRetry?: () => void
  /** Way on after a failed exam. */
  skip?: { label: string; onClick: () => void }
  /** Where the quiet button leads; the map by default. */
  back?: { href: string; label: string }
  celebrate?: boolean
}

export function Result(props: ResultProps) {
  const { passed, title, text, ticket, accuracy, xp, streak, weakTopics = [], missed = [], missedTitle = "کلمه‌هایی که برمی‌گردند به مرور", again, next, onRetry, skip, celebrate, back = { href: "/", label: "برگشت به نقشه" } } = props

  useEffect(() => {
    if (!passed) return
    chime("done")
    if (!celebrate || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const css = getComputedStyle(document.documentElement)
    const colors = ["--primary", "--pink", "--orange", "--success"].map((name) => toHex(css.getPropertyValue(name))).filter(Boolean)
    void import("canvas-confetti").then(({ default: confetti }) => {
      const burst = { particleCount: 60, spread: 70, startVelocity: 50, ticks: 160, ...(colors.length && { colors }) }
      void confetti({ ...burst, angle: 60, origin: { x: 0, y: 0.7 } })
      void confetti({ ...burst, angle: 120, origin: { x: 1, y: 0.7 } })
    })
  }, [passed, celebrate])

  return (
    <ControlSizeProvider size="xl" asChild>
      <div className="flex min-h-dvh flex-col bg-background">
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-8">
          <div className="flex flex-col items-center gap-3 text-center">
            <IconTile size="lg" tone={passed ? "success" : "warning"} className="animate-pop">
              {passed ? celebrate ? <TrophyIcon /> : <CheckCircleIcon /> : <RefreshIcon />}
            </IconTile>
            <h1 className="text-2xl leading-snug font-bold text-balance">{title}</h1>
            <p className="max-w-sm leading-relaxed text-muted-foreground"><Rich>{text}</Rich></p>
          </div>
          {ticket && <Ticket {...ticket} />}
          <Stats
            label="نتیجه"
            items={[
              { label: "دقت", value: formatPercent(accuracy), icon: <CheckCircleIcon /> },
              { label: "امتیاز", value: formatNumber(xp), icon: <BoltIcon /> },
              { label: "روز پشت‌سرهم", value: formatNumber(streak), icon: <FlameIcon /> },
            ]}
          />
          {weakTopics.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="font-semibold">این‌ها را یک بار دیگر بخوان</h2>
              <ul className="flex flex-col gap-1 text-muted-foreground">
                {weakTopics.map((topic) => <li key={topic}><Rich>{topic}</Rich></li>)}
              </ul>
            </section>
          )}
          {missed.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="font-semibold">{missedTitle}</h2>
              <ul className="flex flex-col gap-1">
                {missed.map((word) => (
                  <li key={word.de} className="flex items-baseline justify-between gap-4">
                    <span className="text-muted-foreground">{word.fa}</span>
                    <GermanWord de={word.de} className="font-semibold" />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </main>
        <footer className="sticky bottom-0 border-t border-border-subtle bg-background">
          <div className="mx-auto flex w-full max-w-xl flex-col gap-2 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {onRetry && !passed && <Button color="primary" fullWidth onClick={onRetry}>دوباره امتحان می‌کنم</Button>}
            {skip && !passed && <Button variant="outline" fullWidth onClick={skip.onClick}>{skip.label}</Button>}
            {again && passed && <Button color="primary" fullWidth onClick={again.onClick}>{again.label}</Button>}
            {next && passed && (
              <Button asChild color="primary" fullWidth>
                <Link href={next.href}>{next.label}</Link>
              </Button>
            )}
            <Button asChild variant="ghost" fullWidth>
              <Link href={back.href}>{back.label}</Link>
            </Button>
          </div>
        </footer>
      </div>
    </ControlSizeProvider>
  )
}

function Ticket({ line, from, to }: { line: string; from: string; to: string }) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-card">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <De className="rounded-md bg-primary px-2 py-0.5 font-bold text-primary-foreground">{line}</De>
        <De>Fahrschein · entwertet</De>
      </div>
      <div className="flex items-center gap-3">
        <span className="min-w-0 flex-1 text-start font-semibold"><Rich>{from}</Rich></span>
        <span aria-hidden className="flex w-20 shrink-0 items-center gap-1.5 text-primary">
          <span className="h-0.5 flex-1 bg-primary" />
          <TrainIcon className="size-5" />
          <span className="h-0.5 flex-1 bg-primary" />
        </span>
        <span className="min-w-0 flex-1 text-end font-semibold"><Rich>{to}</Rich></span>
      </div>
    </div>
  )
}

/** canvas-confetti only reads hex, the theme is written in other colour spaces. */
function toHex(color: string): string {
  const context = document.createElement("canvas").getContext("2d")
  if (!context || !color.trim()) return ""
  context.fillStyle = color.trim()
  context.fillRect(0, 0, 1, 1)
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`
}
