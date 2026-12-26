import type { DictionaryWord, VocabLesson } from "./course"
import type { Progress } from "./progress"

export const NEW_WORDS = 8
export type VocabMode = "neu" | "artikel" | "plural"
export const VOCAB_MODES: VocabMode[] = ["neu", "artikel", "plural"]

export const wordsOf = (lesson: VocabLesson): DictionaryWord[] => lesson.groups.flatMap((group) => group.words)

/** The next words nobody has asked about yet, topic by topic. A short rest joins the last round. */
export function newWords(lesson: VocabLesson, progress: Progress): DictionaryWord[] {
  const fresh = wordsOf(lesson).filter((word) => !progress.words[word.id])
  return fresh.slice(0, fresh.length < NEW_WORDS + 4 ? fresh.length : NEW_WORDS)
}

/** For drills: words already met, the shakiest first, then the rest of the lesson. `words` should come shuffled. */
export function byNeed(words: readonly DictionaryWord[], progress: Progress): DictionaryWord[] {
  const rank = (word: DictionaryWord) => progress.words[word.id]?.b ?? 99
  return [...words].sort((a, b) => rank(a) - rank(b))
}

/** A drill asks only for the article or the plural, so a right answer is no proof that the word is known.
 * Only slips count, and only for words that were taught before. */
export function drillGrades(grades: Record<string, boolean>, progress: Progress): Record<string, boolean> {
  return Object.fromEntries(Object.entries(grades).filter(([id, ok]) => !ok && progress.words[id]))
}

export type WordKind = "der" | "die" | "das" | "verb" | "other"
export const kindOf = (word: DictionaryWord): WordKind => word.art ?? (/^(er|es) /.test(word.forms ?? "") ? "verb" : "other")

/** Where an unfinished round is kept, see `saveDraft`. */
export const vocabDraft = (n: number, mode: VocabMode) => `wort.${n}.${mode}`
