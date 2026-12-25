import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { ChevronStartIcon } from "@/components/icons"
import { GrammarBlocks } from "@/components/learn/grammar-blocks"
import { SoundList } from "@/components/learn/session/teaching"
import { De, Rich } from "@/components/learn/text"
import { Button } from "@/components/ui/button"
import { lessonOutline, loadLesson, outline } from "@/lib/learn/course"
import { formatNumber } from "@/lib/persian"

type Props = { params: Promise<{ n: string }> }

export const generateStaticParams = () => outline.map((lesson) => ({ n: String(lesson.n) }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lesson = lessonOutline(Number((await params).n))
  return { title: lesson && `راهنمای درس ${formatNumber(lesson.n)}` }
}

export default async function Page({ params }: Props) {
  const { n } = await params
  if (!outline.some((entry) => String(entry.n) === n)) notFound()
  const lesson = await loadLesson(Number(n))
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-10 px-4 pt-2">
      <header className="flex flex-col items-start gap-2">
        <Button asChild variant="ghost" color="default" className="-ms-3">
          <Link href="/guide"><ChevronStartIcon className="size-5" />همهٔ درس‌ها</Link>
        </Button>
        <h1 className="text-2xl leading-snug font-bold">درس {formatNumber(lesson.n)}: {lesson.fa}</h1>
      </header>
      {lesson.grammar.map((topic) => (
        <section key={topic.de} className="flex flex-col gap-4">
          <h2 className="text-xl leading-snug font-bold"><Rich>{topic.fa}</Rich></h2>
          <GrammarBlocks blocks={topic.blocks} />
        </section>
      ))}
      <section className="flex flex-col gap-4">
        <h2 className="text-xl leading-snug font-bold">تلفظ: <De>{lesson.sound.title}</De></h2>
        <p className="leading-loose text-muted-foreground"><Rich>{lesson.sound.tip}</Rich></p>
        <SoundList sound={lesson.sound} />
      </section>
    </main>
  )
}
