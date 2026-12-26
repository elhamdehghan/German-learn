import type { Clue } from "./nouns"

export type Voice = "m" | "f"
export type Article = "der" | "die" | "das"

export type Word = {
  id: string
  de: string
  art?: Article
  noun?: string
  /** Plural of a noun, or "er geht, ist gegangen" for a verb. */
  forms?: string
  fa: string
  /** Empty for a few words of the lists, such as nationalities. */
  ex: string
  exFa: string
  /** Audio clip ids: the word, its example and its forms. */
  a: string
  ea: string
  fa2?: string
  /** Lesson number; only set in the dictionary. */
  n?: number
}

export type GrammarBlock =
  | { t: "p" | "n"; text: string }
  | { t: "t"; head: string[]; rows: string[][] }
  | { t: "e"; de: string; fa: string; a: string }

export type GrammarExercise =
  | { t: "gap"; q: string; answer: string; options: string[]; fa: string; why: string; a?: string }
  | { t: "type"; q: string; answer: string; fa: string; why: string; a?: string }
  | { t: "order"; de: string; fa: string; a: string }
  | { t: "pick"; q: string; answer: string; options: string[]; why: string }

export type Grammar = { de: string; fa: string; blocks: GrammarBlock[]; exercises: GrammarExercise[] }
export type DialogLine = { v: Voice; name: string; de: string; fa: string; a: string }
export type Dialog = {
  title: string
  scene: string
  lines: DialogLine[]
  questions: { q: string; answer: string; options: string[] }[]
}
export type Phrase = { de: string; fa: string; note: string; a: string }
export type SoundItem = { de: string; ipa: string; fa: string; a: string; a2: string }
export type Sound = { title: string; tip: string; items: SoundItem[] }

export type Lesson = {
  n: number
  level: "A1" | "A2"
  de: string
  fa: string
  goal: string
  city: string
  words: { title: string; items: Word[] }[]
  grammar: Grammar[]
  dialog: Dialog
  alltag: Phrase[]
  sound: Sound
}

export type LessonOutline = Pick<Lesson, "n" | "level" | "de" | "fa" | "goal" | "city"> & {
  words: { title: string; count: number }[]
  grammar: { de: string; fa: string }[]
  dialog: string
  sound: string
}

export type StepKind = "words" | "grammar" | "dialog" | "alltag" | "sound" | "exam"
export type Step = {
  /** Unique across the course, e.g. "3.w1". */
  id: string
  lesson: number
  key: string
  kind: StepKind
  index: number
  /** Persian; German parts in braces. */
  title: string
}

/** One screen of a session. Teaching screens have no right or wrong answer. */
export type Item =
  | { t: "word"; word: Word; clue?: Clue }
  | { t: "phrase"; phrase: Phrase }
  | { t: "explain"; grammar: Grammar }
  | { t: "dialog"; dialog: Dialog }
  | { t: "sound"; sound: Sound }
  | ({ wordId?: string; topic?: string } & Exercise)

export type Choice = { text: string; ipa?: string }
export type Exercise =
  | {
      t: "choice"
      ask: string
      /** Shown prompt; left out when the learner has to listen. */
      prompt?: string
      hint?: string
      audio?: string
      /** Clip that is only played once the answer is in, so it can't give it away. */
      reveal?: string
      options: Choice[]
      answer: string
      solution?: string
      why?: string
    }
  | { t: "article"; ask: string; noun: string; fa: string; answer: Article; reveal: string }
  | {
      t: "type"
      ask: string
      prompt?: string
      hint?: string
      audio?: string
      reveal?: string
      answer: string
      solution?: string
      why?: string
    }
  | { t: "order"; ask: string; fa: string; tokens: string[]; answer: string; reveal: string }
  | { t: "match"; ask: string; pairs: { de: string; fa: string; a: string }[] }
  | { t: "speak"; ask: string; de: string; fa: string; audio: string; ipa?: string }
