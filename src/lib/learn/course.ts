import outlineJson from "@/content/generated/outline.json"
import { indexNouns, type NounIndex } from "./nouns"
import type { Lesson, LessonOutline, Step, StepKind, Word } from "./types"

export const outline = outlineJson as LessonOutline[]

const KIND_TITLE: Record<Exclude<StepKind, "words" | "grammar" | "form">, string> = {
  dialog: "گفت‌وگو",
  alltag: "حرف‌های روزمره",
  sound: "تلفظ",
  exam: "آزمون درس",
}

/** The stops of one lesson, in travel order: its sections, or else new words and theory in turns. */
export function stepsOf(lesson: LessonOutline): Step[] {
  const n = lesson.n
  const step = (kind: StepKind, key: string, index: number, title: string): Step => ({
    id: `${n}.${key}`,
    lesson: n,
    key,
    kind,
    index,
    title,
  })
  const exam = step("exam", "x", 0, KIND_TITLE.exam)
  if (lesson.sections) {
    return [...lesson.sections.map((s, i) => ({ ...step(s.kind, s.key, i, s.title), parts: s.parts, goal: s.goal })), exam]
  }
  const words = lesson.words.map((group, i) => step("words", `w${i}`, i, group.title))
  const grammar = lesson.grammar.map((topic, i) => step("grammar", `g${i}`, i, topic.fa))
  const steps = [
    words[0],
    grammar[0],
    words[1],
    grammar[1],
    step("dialog", "d", 0, `${KIND_TITLE.dialog}: ${lesson.dialog}`),
    words[2],
    grammar[2],
    step("alltag", "a", 0, KIND_TITLE.alltag),
    words[3],
    grammar[3],
    step("sound", "s", 0, `${KIND_TITLE.sound}: {${lesson.sound}}`),
    exam,
  ]
  return steps.filter((s): s is Step => Boolean(s))
}

export const course: Step[] = outline.flatMap(stepsOf)
export const lessonOutline = (n: number) => outline.find((lesson) => lesson.n === n)
export const findStep = (id: string) => course.find((step) => step.id === id)
export const stepHref = (step: Step) => `/lernen/${step.lesson}/${step.key}`
/** The questions of a stop; a section has a page to read in front of them. */
export const practiceHref = (step: Step) => (step.parts ? `${stepHref(step)}/ueben` : stepHref(step))
/** Where lesson n starts. */
export const lessonHref = (n: number) => stepHref(course.find((step) => step.lesson === n) ?? course[0])
export const lineOf = (lesson: Pick<LessonOutline, "level">) => (lesson.level === "A1" ? "U1" : "U2")

const loaders: Record<number, () => Promise<{ default: unknown }>> = {
  1: () => import("@/content/generated/l01.json"),
  2: () => import("@/content/generated/l02.json"),
  3: () => import("@/content/generated/l03.json"),
  4: () => import("@/content/generated/l04.json"),
  5: () => import("@/content/generated/l05.json"),
  6: () => import("@/content/generated/l06.json"),
  7: () => import("@/content/generated/l07.json"),
  8: () => import("@/content/generated/l08.json"),
  9: () => import("@/content/generated/l09.json"),
  10: () => import("@/content/generated/l10.json"),
  11: () => import("@/content/generated/l11.json"),
  12: () => import("@/content/generated/l12.json"),
  13: () => import("@/content/generated/l13.json"),
  14: () => import("@/content/generated/l14.json"),
  15: () => import("@/content/generated/l15.json"),
  16: () => import("@/content/generated/l16.json"),
  17: () => import("@/content/generated/l17.json"),
  18: () => import("@/content/generated/l18.json"),
}

export async function loadLesson(n: number): Promise<Lesson> {
  const data = await loaders[n]()
  return data.default as Lesson
}

export type DictionaryWord = Word & { n: number }

/** Every word there is: those of the 18 lessons and those only the "لغت" tab has. */
export async function loadDictionary(): Promise<DictionaryWord[]> {
  const data = await import("@/content/generated/dictionary.json")
  return data.default as DictionaryWord[]
}

export type VocabLesson = { n: number; groups: { title: string; words: DictionaryWord[] }[] }
export type Vocabulary = { lessons: VocabLesson[]; all: DictionaryWord[]; index: NounIndex }

export const VOCAB_LESSONS = [1, 2, 3, 4, 5, 6, 7, 8] as const

let vocabulary: Promise<Vocabulary> | null = null

/** The word lists of the "لغت" tab, lesson by lesson and topic by topic. */
export function loadVocabulary(): Promise<Vocabulary> {
  vocabulary ??= Promise.all([loadDictionary(), import("@/content/generated/vocab.json")]).then(([dictionary, lists]) => {
    const byId = new Map(dictionary.map((word) => [word.id, word]))
    const lessons = lists.default.map(({ n, groups }) => ({
      n,
      groups: groups.map(({ title, ids }) => ({ title, words: ids.flatMap((id) => byId.get(id) ?? []) })),
    }))
    const all = lessons.flatMap((lesson) => lesson.groups.flatMap((group) => group.words))
    return { lessons, all, index: indexNouns(all) }
  })
  // A failed download may be tried again.
  vocabulary.catch(() => (vocabulary = null))
  return vocabulary
}
