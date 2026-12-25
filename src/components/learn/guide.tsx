"use client"

import Link from "next/link"
import { useDeferredValue, useMemo, useState } from "react"

import { ChevronEndIcon, SearchIcon } from "@/components/icons"
import { LinePlate } from "@/components/learn/step-icon"
import { De, Rich } from "@/components/learn/text"
import { useDictionary, WordList } from "@/components/learn/review"
import { Button } from "@/components/ui/button"
import { EmptyState, EmptyStateDescription, EmptyStateIcon, EmptyStateTitle } from "@/components/ui/empty-state"
import { SearchField } from "@/components/ui/search-field"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { lineOf, outline } from "@/lib/learn/course"
import { formatNumber, toSearchKey } from "@/lib/persian"

export function Guide() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pt-2">
      <h1 className="text-2xl leading-snug font-bold">راهنما</h1>
      <Tabs defaultValue="grammar" className="gap-5">
        <TabsList className="w-full">
          <TabsTrigger value="grammar" className="flex-1">گرامر و تلفظ</TabsTrigger>
          <TabsTrigger value="words" className="flex-1">واژه‌نامه</TabsTrigger>
        </TabsList>
        <TabsContent value="grammar"><GrammarIndex /></TabsContent>
        <TabsContent value="words"><Dictionary /></TabsContent>
      </Tabs>
    </main>
  )
}

function GrammarIndex() {
  return (
    <ol className="flex flex-col divide-y divide-border-subtle rounded-xl border border-border bg-card">
      {outline.map((lesson) => (
        <li key={lesson.n}>
          <Link
            href={`/guide/${lesson.n}`}
            className="flex items-center gap-3 p-4 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <LinePlate line={lineOf(lesson)} className="self-start text-sm" />
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="font-semibold">{formatNumber(lesson.n)}. {lesson.fa}</span>
              <span className="text-sm leading-relaxed text-muted-foreground">
                {lesson.grammar.map((topic, i) => (
                  <span key={topic.de}>{i > 0 && "، "}<Rich>{topic.fa}</Rich></span>
                ))}
              </span>
            </span>
            <ChevronEndIcon className="size-5 shrink-0 text-muted-foreground" />
          </Link>
        </li>
      ))}
    </ol>
  )
}

const germanKey = (text: string) =>
  text.toLowerCase().replace(/ß/g, "ss").replace(/ä|ae/g, "a").replace(/ö|oe/g, "o").replace(/ü|ue/g, "u")

const PAGE = 40

function Dictionary() {
  const words = useDictionary()
  const [query, setQuery] = useState("")
  const [limit, setLimit] = useState(PAGE)
  const wanted = useDeferredValue(query.trim())
  const index = useMemo(
    () => words?.map((word) => ({ word, de: germanKey(`${word.de} ${word.forms ?? ""}`), fa: toSearchKey(word.fa) })) ?? [],
    [words],
  )
  const found = useMemo(() => {
    if (!wanted) return index.map((entry) => entry.word)
    const de = germanKey(wanted)
    const fa = toSearchKey(wanted)
    // Matches at the start of a word come first.
    return index
      .filter((entry) => entry.de.includes(de) || entry.fa.includes(fa))
      .sort((a, b) => Number(` ${b.de} ${b.fa}`.includes(` ${de}`)) - Number(` ${a.de} ${a.fa}`.includes(` ${de}`)))
      .map((entry) => entry.word)
  }, [index, wanted])

  return (
    <div className="flex flex-col gap-4">
      <SearchField
        aria-label="جستجو در واژه‌نامه"
        placeholder="آلمانی یا فارسی، مثلاً Apfel یا سیب"
        value={query}
        onValueChange={(value: string) => {
          setQuery(value)
          setLimit(PAGE)
        }}
      />
      {!words ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : found.length === 0 ? (
        <EmptyState>
          <EmptyStateIcon><SearchIcon /></EmptyStateIcon>
          <EmptyStateTitle>چیزی پیدا نشد</EmptyStateTitle>
          <EmptyStateDescription>شکل سادهٔ کلمه را بنویس، مثلاً <De>gehen</De> به‌جای <De>ging</De>.</EmptyStateDescription>
        </EmptyState>
      ) : (
        <>
          <p role="status" className="text-sm text-muted-foreground">{formatNumber(found.length)} کلمه</p>
          <WordList words={found.slice(0, limit)} />
          {found.length > limit && (
            <Button variant="outline" onClick={() => setLimit(limit + PAGE)}>نمایش کلمه‌های بیشتر</Button>
          )}
        </>
      )}
    </div>
  )
}
