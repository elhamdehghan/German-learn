import { AudioButton } from "@/components/learn/audio-button"
import { articleTone, De, GermanWord, PluralWord, Rich } from "@/components/learn/text"
import { Card } from "@/components/ui/card"
import { type Clue, pluralHint, pluralOf } from "@/lib/learn/nouns"
import type { Article, Word } from "@/lib/learn/types"
import { cn } from "@/lib/utils"

export const GENDER: Record<Article, string> = { der: "مذکر", die: "مؤنث", das: "خنثی" }

/** Everything about one word. The whole head carries the colour of the gender, so the eye learns it too. */
export function WordCard({ word, clue }: { word: Word; clue?: Clue | null }) {
  const hint = word.art ? pluralHint(word) : null
  return (
    <Card className="gap-0 overflow-hidden p-0">
      <div className={cn("flex flex-col items-center gap-3 px-6 py-6 text-center", word.art && articleTone[word.art])}>
        {word.art && word.forms !== "(nur Plural)" && <span className="text-sm font-medium">{GENDER[word.art]}</span>}
        <De className="text-3xl leading-snug font-bold text-balance">{word.de}</De>
        <p className={cn("text-lg", !word.art && "text-muted-foreground")}><Rich>{word.fa}</Rich></p>
        <AudioButton clip={word.a} label="پخش تلفظ کلمه" className="text-current" />
      </div>
      {word.art && (pluralOf(word) || hint) && (
        <div className="flex items-center gap-3 border-t border-border-subtle py-3 ps-4 pe-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-sm text-muted-foreground">جمع</span>
              {pluralOf(word) && <PluralWord word={word} className="text-lg font-medium" />}
            </span>
            {hint && <span className="text-sm text-muted-foreground"><Rich>{hint}</Rich></span>}
          </div>
          {word.fa2 && <AudioButton clip={word.fa2} label="پخش جمع" />}
        </div>
      )}
      {!word.art && word.forms && (
        <div className="flex items-center gap-3 border-t border-border-subtle py-2 ps-4 pe-2">
          <span className="text-sm text-muted-foreground">صرف</span>
          <De className="min-w-0 flex-1 text-end font-medium">{word.forms}</De>
          {word.fa2 && <AudioButton clip={word.fa2} label="پخش این شکل" />}
        </div>
      )}
      {clue && word.art && (
        <div className="flex flex-col gap-1 border-t border-border-subtle px-4 py-3">
          <span className="text-sm text-muted-foreground">چرا <GermanWord de={word.art} className="font-semibold" />؟</span>
          <p className="leading-relaxed"><Rich>{clue.text}</Rich></p>
        </div>
      )}
      {word.ex && (
        <div className="flex items-center gap-3 border-t border-border-subtle bg-muted py-4 ps-4 pe-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <De className="self-start text-lg leading-snug font-medium">{word.ex}</De>
            <p className="text-sm text-muted-foreground">{word.exFa}</p>
          </div>
          <AudioButton clip={word.ea} label="پخش جملهٔ نمونه" />
        </div>
      )}
    </Card>
  )
}
