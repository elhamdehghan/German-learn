import type { ComponentProps, ReactNode } from "react"

import { pluralParts } from "@/lib/learn/nouns"
import type { Article, Word } from "@/lib/learn/types"
import { cn } from "@/lib/utils"

/** German text inside the Persian interface: own font, own direction, right pronunciation in screen readers. */
export function De({ className, ...props }: ComponentProps<"bdi">) {
  return <bdi lang="de" dir="ltr" className={className} {...props} />
}

export function Ipa({ children, className }: { children: string; className?: string }) {
  return (
    <bdi lang="de-fonipa" dir="ltr" className={cn("text-muted-foreground", className)}>
      [{children}]
    </bdi>
  )
}

const PERSIAN = /[\u0600-\u06FF]/
export const isPersian = (text: string) => PERSIAN.test(text)

/** A run of Latin words, with the punctuation that sits between them. */
const LATIN_RUN = /([A-Za-zÀ-ž][A-Za-zÀ-ž0-9’'-]*(?:(?:[ ,/]|\.{3} ?)+[A-Za-zÀ-ž][A-Za-zÀ-ž0-9’'-]*)*[!?]?)/g

function withGerman(text: string, key: string): ReactNode[] {
  return text.split(LATIN_RUN).map((part, i) => (i % 2 ? <De key={`${key}${i}`}>{part}</De> : part))
}

/** Persian prose with German in it. `{…}` marks German to stress, `**…**` marks Persian to stress. */
export function Rich({ children }: { children: string }) {
  return children.split(/(\{[^}]+\}|\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith("{")) {
      const inner = part.slice(1, -1)
      return isPersian(inner) ? (
        <strong key={i} className="font-semibold text-foreground">{withGerman(inner, `${i}-`)}</strong>
      ) : (
        <De key={i} className="font-semibold text-foreground">{inner}</De>
      )
    }
    if (part.startsWith("**")) {
      return <strong key={i} className="font-semibold text-foreground">{withGerman(part.slice(2, -2), `${i}-`)}</strong>
    }
    return withGerman(part, `${i}-`)
  })
}

/** Picks the language by itself: for table cells and answer options that can be either. */
export function Auto({ children, className }: { children: string; className?: string }) {
  if (/[A-Za-zÀ-ž]/.test(children) && !isPersian(children) && !children.includes("{")) return <De className={className}>{children}</De>
  return <span className={className}><Rich>{children}</Rich></span>
}

/** Each gender keeps one colour everywhere in the app. */
export const articleTone: Record<Article, string> = {
  der: "bg-primary-subtle text-primary-subtle-foreground",
  die: "bg-pink-subtle text-pink-subtle-foreground",
  das: "bg-success-subtle text-success-subtle-foreground",
}
/** Only the text colour of a gender. */
export const articleText: Record<Article, string> = {
  der: "text-primary-subtle-foreground",
  die: "text-pink-subtle-foreground",
  das: "text-success-subtle-foreground",
}

/** A German word with its article in the colour of its gender. */
export function GermanWord({ de, className }: { de: string; className?: string }) {
  const article = /^(der|die|das) (.+)$/.exec(de)
  if (!article) return <De className={className}>{de}</De>
  return (
    <De className={className}>
      <span className={articleText[article[1] as Article]}>{article[1]}</span> {article[2]}
    </De>
  )
}

/** The plural with its article, and the letters that are new compared with the singular in bold. */
export function PluralWord({ word, className }: { word: Word; className?: string }) {
  return (
    <De className={className}>
      <span className={articleText.die}>die</span>{" "}
      {pluralParts(word).map((part, i) =>
        part.changed ? <strong key={i} className="font-bold text-foreground underline decoration-2 underline-offset-4">{part.text}</strong> : <span key={i}>{part.text}</span>,
      )}
    </De>
  )
}

/** A sentence with a gap; the hint in brackets may be Persian. */
export function GapSentence({ text, fill, tone }: { text: string; fill?: string; tone?: "success" | "destructive" }) {
  const hint = /\s*\(([^)]*)\)\s*$/.exec(text)
  const [before, after] = (hint ? text.slice(0, hint.index) : text).split("___")
  return (
    <>
      <De>
        {before}
        <span
          className={cn(
            "inline-block min-w-16 border-b-2 px-1 text-center",
            tone === "success" && "border-success text-success-subtle-foreground",
            tone === "destructive" && "border-destructive text-destructive-subtle-foreground",
            !tone && "border-input text-primary",
          )}
        >
          {fill ?? "\u00a0"}
        </span>
        {after}
      </De>
      {hint && (
        <span className="ms-2 text-sm font-normal text-muted-foreground">
          (<Auto>{hint[1]}</Auto>)
        </span>
      )}
    </>
  )
}
