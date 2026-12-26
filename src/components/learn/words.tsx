"use client"

import Link from "next/link"
import { useDeferredValue, useMemo, useState, useSyncExternalStore } from "react"

import { CheckCircleIcon, CheckIcon, SearchIcon } from "@/components/icons"
import { AudioButton } from "@/components/learn/audio-button"
import { useVocabulary } from "@/components/learn/review"
import { articleTone, De, GermanWord, PluralWord, Rich } from "@/components/learn/text"
import { WordCard } from "@/components/learn/word-card"
import { Button } from "@/components/ui/button"
import { ControlSizeProvider } from "@/components/ui/control-size"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer"
import { EmptyState, EmptyStateActions, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/ui/empty-state"
import { Progress } from "@/components/ui/progress"
import { SearchField } from "@/components/ui/search-field"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { type DictionaryWord, lessonOutline, VOCAB_LESSONS, type VocabLesson } from "@/lib/learn/course"
import { clueOf, type NounIndex, pluralOf, type Shelf, shelves } from "@/lib/learn/nouns"
import { useNow } from "@/lib/learn/clock"
import { openDraft } from "@/lib/learn/progress"
import { searchWords } from "@/lib/learn/search"
import { useProgress } from "@/lib/learn/store"
import type { Article } from "@/lib/learn/types"
import { kindOf, NEW_WORDS, newWords, vocabDraft, type WordKind, wordsOf } from "@/lib/learn/vocab"
import { formatNumber } from "@/lib/persian"
import { cn } from "@/lib/utils"

const KINDS: { kind: WordKind; label: string }[] = [
  { kind: "der", label: "der" },
  { kind: "die", label: "die" },
  { kind: "das", label: "das" },
  { kind: "verb", label: "فعل" },
  { kind: "other", label: "بقیه" },
]
const isArticle = (kind: WordKind): kind is Article => kind !== "verb" && kind !== "other"

const SHELF_TEXT: Record<Article, string> = {
  der: "هر چه اینجاست آبی است. قانون هر گروه را یاد بگیر تا لازم نباشد تک‌تک حفظ کنی.",
  die: "هر چه اینجاست صورتی است. جمعِ همهٔ اسم‌ها هم {die} می‌گیرد، حتی {der} و {das}.",
  das: "هر چه اینجاست نارنجی است. جمعشان {die} می‌شود: {das Kind}، {die Kinder}.",
}

const LIMIT = 40

const noSubscription = () => () => {}
/** The lesson a session was started from comes back in the address. */
const useLinkedLesson = () =>
  useSyncExternalStore(
    noSubscription,
    () => VOCAB_LESSONS.find((n) => String(n) === new URLSearchParams(location.search).get("l")) ?? 0,
    () => 0,
  )

export function Words() {
  const vocabulary = useVocabulary()
  const progress = useProgress()
  const linked = useLinkedLesson()
  const [chosen, setChosen] = useState<number | null>(null)
  const [kind, setKind] = useState<WordKind>("der")
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState<DictionaryWord | null>(null)
  const [shown, setShown] = useState(false)
  const wanted = useDeferredValue(query.trim())
  const found = useMemo(() => (vocabulary && wanted ? searchWords(vocabulary.all, wanted) : []), [vocabulary, wanted])

  const show = (word: DictionaryWord) => {
    setOpen(word)
    setShown(true)
  }
  const total = vocabulary?.all.length ?? 0
  const header = (
    <header className="flex flex-col gap-1">
      <h1 className="text-2xl leading-snug font-bold">لغت</h1>
      <p className="leading-relaxed text-muted-foreground">
        {total ? `${formatNumber(total)} لغت` : "لغت‌های"} هشت درس اول <De>A1</De>، هر اسم با رنگ آرتیکل و جمعش.
      </p>
    </header>
  )

  if (!vocabulary || !progress) {
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pt-2">
        {header}
        <Skeleton className="h-12 rounded-xl" />
        <Skeleton className="h-56 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </main>
    )
  }

  // Without a choice: the first lesson that still has new words.
  const current = chosen ?? (linked || (vocabulary.lessons.find((l) => newWords(l, progress).length > 0)?.n ?? 1))
  const lesson = vocabulary.lessons.find((l) => l.n === current)!

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pt-2">
      {header}
      <SearchField
        aria-label="جستجو در لغت‌ها"
        placeholder="آلمانی یا فارسی، مثلاً Apfel یا سیب"
        value={query}
        onValueChange={(value: string) => setQuery(value)}
      />
      {wanted ? (
        found.length === 0 ? (
          <EmptyState>
            <EmptyStateIcon><SearchIcon /></EmptyStateIcon>
            <EmptyStateTitle>چیزی پیدا نشد</EmptyStateTitle>
            <EmptyStateDescription>شکل سادهٔ کلمه را بنویس، یا معنی فارسی‌اش را امتحان کن.</EmptyStateDescription>
            <EmptyStateActions><Button variant="outline" onClick={() => setQuery("")}>پاک کردن جستجو</Button></EmptyStateActions>
          </EmptyState>
        ) : (
          <section className="flex flex-col gap-3">
            <p role="status" className="text-sm text-muted-foreground">
              {formatNumber(found.length)} لغت{found.length > LIMIT && `، ${formatNumber(LIMIT)} تای اول را می‌بینی`}
            </p>
            <Rows words={found.slice(0, LIMIT)} onOpen={show} />
          </section>
        )
      ) : (
        <Tabs value={String(current)} onValueChange={(value) => setChosen(Number(value))} className="gap-4">
          <TabsList className="w-full" aria-label="درس">
            {VOCAB_LESSONS.map((n) => (
              <TabsTrigger key={n} value={String(n)} aria-label={`درس ${formatNumber(n)}`} className="min-w-0 px-0">{formatNumber(n)}</TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value={String(current)} className="flex flex-col gap-8">
            <LessonCard lesson={lesson} />
            <Shelves lesson={lesson} index={vocabulary.index} kind={kind} onKind={setKind} onOpen={show} />
          </TabsContent>
        </Tabs>
      )}
      <Drawer open={shown} onOpenChange={setShown}>
        <DrawerContent aria-describedby={undefined}>
          {open && (
            <div className="mx-auto flex w-full max-w-xl flex-col gap-4 overflow-y-auto px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <DrawerTitle className="sr-only"><De>{open.de}</De></DrawerTitle>
              <WordCard word={open} clue={clueOf(open, vocabulary.index)} />
              <Button variant="outline" fullWidth onClick={() => setShown(false)}>بستن</Button>
            </div>
          )}
        </DrawerContent>
      </Drawer>
    </main>
  )
}

function LessonCard({ lesson }: { lesson: VocabLesson }) {
  const progress = useProgress()!
  const words = wordsOf(lesson)
  const met = words.filter((word) => progress.words[word.id]).length
  const next = newWords(lesson, progress).length
  const draft = openDraft(progress, vocabDraft(lesson.n, "neu"), useNow())
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-card">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg leading-snug font-bold">درس {formatNumber(lesson.n)}: {lessonOutline(lesson.n)?.fa}</h2>
        <p className="text-sm text-muted-foreground">
          {next ? `${formatNumber(met)} از ${formatNumber(words.length)} لغت را یاد گرفته‌ای` : `هر ${formatNumber(words.length)} لغت را دیده‌ای؛ حالا نوبت مرور است`}
        </p>
      </div>
      <Progress aria-label="لغت‌های یادگرفتهٔ این درس" value={met} max={words.length} color={next ? "primary" : "success"} />
      <Button asChild color="primary" fullWidth>
        {next ? (
          <Link href={`/wortschatz/${lesson.n}/neu`}>{draft ? "ادامهٔ لغت‌های تازه" : `${formatNumber(next)} لغت تازه یاد بگیر`}</Link>
        ) : (
          <Link href="/wiederholen">مرور لغت‌ها</Link>
        )}
      </Button>
      <div className="grid grid-cols-2 gap-2">
        <Button asChild variant="flat" color="primary"><Link href={`/wortschatz/${lesson.n}/artikel`}>تمرین آرتیکل</Link></Button>
        <Button asChild variant="flat" color="primary"><Link href={`/wortschatz/${lesson.n}/plural`}>تمرین جمع</Link></Button>
      </div>
      {next > 0 && met === 0 && (
        <p className="text-sm leading-relaxed text-muted-foreground">
          هر بار {formatNumber(NEW_WORDS)} لغت، حدود پنج دقیقه. بعدش درست وقتی که داری فراموششان می‌کنی، در «مرور» برمی‌گردند.
        </p>
      )}
    </section>
  )
}

function Shelves({ lesson, index, kind, onKind, onOpen }: {
  lesson: VocabLesson
  index: NounIndex
  kind: WordKind
  onKind: (kind: WordKind) => void
  onOpen: (word: DictionaryWord) => void
}) {
  const words = wordsOf(lesson)
  const count = (wanted: WordKind) => words.filter((word) => kindOf(word) === wanted).length
  const groups: Shelf<DictionaryWord>[] = isArticle(kind)
    ? shelves(words.filter((word) => word.art === kind), index)
    : lesson.groups.flatMap(({ title, words: list }) => {
        const own = list.filter((word) => kindOf(word) === kind)
        return own.length ? [{ key: title, title, text: "", words: own }] : []
      })
  return (
    <Tabs value={kind} onValueChange={(value) => onKind(value as WordKind)} className="gap-5">
      <TabsList className="w-full" aria-label="دسته‌بندی لغت‌ها">
        {KINDS.map(({ kind: value, label }) => (
          <TabsTrigger
            key={value}
            value={value}
            className={cn(
              "min-w-0 gap-1 px-0",
              value === "der" && "data-[state=active]:bg-primary-subtle data-[state=active]:text-primary-subtle-foreground dark:data-[state=active]:bg-primary-subtle",
              value === "die" && "data-[state=active]:bg-pink-subtle data-[state=active]:text-pink-subtle-foreground dark:data-[state=active]:bg-pink-subtle",
              value === "das" && "data-[state=active]:bg-orange-subtle data-[state=active]:text-orange-subtle-foreground dark:data-[state=active]:bg-orange-subtle",
            )}
          >
            {isArticle(value) ? <De className="font-bold">{label}</De> : <span>{label}</span>}
            <span className="text-xs tabular-nums">{formatNumber(count(value))}</span>
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value={kind} className="flex flex-col gap-8">
        {isArticle(kind) && <p className={cn("rounded-xl px-4 py-3 leading-relaxed [&_bdi]:text-current", articleTone[kind])}><Rich>{SHELF_TEXT[kind]}</Rich></p>}
        {groups.map((group) => (
          <section key={group.key} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h3 className="flex items-baseline justify-between gap-3 text-lg font-bold">
                <span><Rich>{group.title}</Rich></span>
                <span className="text-sm font-normal text-muted-foreground">{formatNumber(group.words.length)} لغت</span>
              </h3>
              {group.text && <p className="text-sm leading-relaxed text-muted-foreground"><Rich>{group.text}</Rich></p>}
            </div>
            <Rows words={group.words} onOpen={onOpen} />
          </section>
        ))}
      </TabsContent>
    </Tabs>
  )
}

const NUMBER: Record<string, string> = { "(nur Singular)": "جمع ندارد", "(nur Plural)": "همیشه جمع" }

function Rows({ words, onOpen }: { words: DictionaryWord[]; onOpen: (word: DictionaryWord) => void }) {
  const progress = useProgress()
  return (
    <ControlSizeProvider size="lg" asChild>
      <ul className="divide-y divide-border-subtle overflow-hidden rounded-xl border border-border bg-card">
        {words.map((word) => {
          const box = progress?.words[word.id]?.b
          return (
            <li key={word.id} className="flex items-center gap-1 pe-2">
              <Button
                variant="ghost"
                className="h-auto min-w-0 flex-1 justify-start rounded-none py-3 ps-4 pe-1 text-start font-normal whitespace-normal"
                onClick={() => onOpen(word)}
              >
                <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
                  <span className="flex items-center gap-2">
                    <GermanWord de={word.de} className="text-lg leading-snug font-semibold" />
                    {box !== undefined && (box >= 5 ? (
                      <CheckCircleIcon className="size-4 text-success-subtle-foreground" aria-label="بلدی" />
                    ) : (
                      <CheckIcon className="size-4 text-muted-foreground" aria-label="یاد گرفته‌ای" />
                    ))}
                  </span>
                  {word.art && word.forms && (
                    <span className="flex flex-wrap items-baseline gap-x-2 text-sm text-muted-foreground">
                      {pluralOf(word) ? <><span>جمع</span><PluralWord word={word} className="text-base" /></> : NUMBER[word.forms]}
                    </span>
                  )}
                  {!word.art && word.forms && <De className="text-sm text-muted-foreground">{word.forms}</De>}
                  <span className="leading-relaxed"><Rich>{word.fa}</Rich></span>
                </span>
              </Button>
              <AudioButton clip={word.a} label={`پخش تلفظ ${word.de}`} />
            </li>
          )
        })}
      </ul>
    </ControlSizeProvider>
  )
}
