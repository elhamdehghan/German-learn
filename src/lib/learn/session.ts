import { clueOf, type NounIndex, pluralOf, wrongPlurals } from "./nouns"
import type { Exercise, Grammar, GrammarExercise, Item, Lesson, Phrase, SoundItem, StepKind, Word } from "./types"

export type Rng = () => number

/** Small seeded generator, so tests can replay a session. */
export function seeded(seed: number): Rng {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const sample = <T>(list: readonly T[], count: number, rng: Rng) => shuffle(list, rng).slice(0, count)

/** Three wrong options: same kind of word first, never one with the same meaning or spelling. */
function rivals(word: Word, pool: readonly Word[], field: "de" | "fa", rng: Rng): string[] {
  const seen = new Set([word[field]])
  const kind = (w: Word) => (w.art ? "noun" : /^(sich )?[a-zäöüß ]+en$|^er /.test(w.de) ? "verb" : "other")
  const usable = shuffle(pool, rng).filter((w) => w.id !== word.id && w.fa !== word.fa && w.de !== word.de)
  usable.sort((a, b) => Number(kind(b) === kind(word)) - Number(kind(a) === kind(word)))
  const out: string[] = []
  for (const candidate of usable) {
    if (seen.has(candidate[field])) continue
    seen.add(candidate[field])
    out.push(candidate[field])
    if (out.length === 3) break
  }
  return out
}

type Made = Item & Exercise

export function meaning(word: Word, pool: readonly Word[], rng: Rng): Made {
  return {
    t: "choice",
    wordId: word.id,
    ask: "یعنی چی؟",
    prompt: word.de,
    audio: word.a,
    options: shuffle([word.fa, ...rivals(word, pool, "fa", rng)], rng).map((text) => ({ text })),
    answer: word.fa,
    solution: `{${word.de}}: ${word.fa}`,
  }
}

export function listenMeaning(word: Word, pool: readonly Word[], rng: Rng): Made {
  return {
    t: "choice",
    wordId: word.id,
    ask: "گوش کن. کدوم معنی درسته؟",
    audio: word.a,
    options: shuffle([word.fa, ...rivals(word, pool, "fa", rng)], rng).map((text) => ({ text })),
    answer: word.fa,
    solution: `{${word.de}}: ${word.fa}`,
  }
}

export function reverse(word: Word, pool: readonly Word[], rng: Rng): Made {
  return {
    t: "choice",
    wordId: word.id,
    ask: "به آلمانی چی می‌شه؟",
    prompt: word.fa,
    reveal: word.a,
    options: shuffle([word.de, ...rivals(word, pool, "de", rng)], rng).map((text) => ({ text })),
    answer: word.de,
    solution: `{${word.de}}: ${word.fa}`,
  }
}

export function article(word: Word): Made | null {
  if (!word.art || !word.noun || word.forms === "(nur Plural)") return null
  return {
    t: "article",
    wordId: word.id,
    ask: "آرتیکلش کدومه؟",
    noun: word.noun,
    fa: word.fa,
    answer: word.art,
    reveal: word.a,
  }
}

/** Singular to plural. One wrong answer keeps the old article, because forgetting "die" is the usual slip. */
export function plural(word: Word, rng: Rng): Made | null {
  const form = pluralOf(word)
  if (!form || !word.art) return null
  const answer = `die ${form}`
  const trap = word.art === "die" ? [] : [`${word.art} ${form}`]
  const wrong = [...trap, ...wrongPlurals(word).map((guess) => `die ${guess}`)].slice(0, 3)
  if (wrong.length < 2) return null
  return {
    t: "choice",
    wordId: word.id,
    ask: "جمعش چی می‌شه؟",
    prompt: word.de,
    hint: word.fa,
    reveal: word.fa2,
    options: shuffle([answer, ...wrong], rng).map((text) => ({ text })),
    answer,
    solution: answer,
  }
}

export function typeWord(word: Word): Made {
  return {
    t: "type",
    wordId: word.id,
    ask: word.art ? "به آلمانی بنویس، با آرتیکل" : "به آلمانی بنویس",
    prompt: word.fa,
    reveal: word.a,
    answer: word.de,
  }
}

export function dictation(word: Word): Made {
  return {
    t: "type",
    wordId: word.id,
    ask: "هرچی می‌شنوی بنویس",
    audio: word.a,
    answer: word.de,
    solution: `{${word.de}}: ${word.fa}`,
  }
}

export function speakLine(de: string, fa: string, audio: string, wordId?: string, ipa?: string): Made {
  return { t: "speak", wordId, ask: "بلند بگو", de, fa, audio, ipa }
}

/** Splits a sentence into tiles. Commas stay on their word; the closing mark is dropped. */
export function tiles(sentence: string): string[] {
  return sentence.replace(/[.!?]+$/, "").split(/\s+/).filter(Boolean)
}

export function order(de: string, fa: string, reveal: string, rng: Rng, wordId?: string): Made | null {
  const words = tiles(de)
  // More than one sentence, or too short or long to be fun on a phone.
  if (words.length < 3 || words.length > 10 || /[.!?:]\s/.test(de)) return null
  let tokens = shuffle(words, rng)
  for (let i = 0; i < 5 && tokens.join(" ") === words.join(" "); i++) tokens = shuffle(words, rng)
  return { t: "order", wordId, ask: "جمله رو بساز", fa, tokens, answer: words.join(" "), reveal }
}

export function match(words: readonly Word[]): Made {
  return {
    t: "match",
    ask: "جفت‌ها رو پیدا کن",
    pairs: words.map((w) => ({ de: w.de, fa: w.fa, a: w.a })),
  }
}

function distinctMeanings(words: readonly Word[]): Word[] {
  const seen = new Set<string>()
  return words.filter((w) => !seen.has(w.fa) && Boolean(seen.add(w.fa)))
}

const present = <T>(value: T | null | undefined): value is T => value != null

function recognise(word: Word, pool: readonly Word[], turn: number, rng: Rng): Made {
  const kinds = [
    () => meaning(word, pool, rng),
    () => article(word) ?? reverse(word, pool, rng),
    () => listenMeaning(word, pool, rng),
    () => reverse(word, pool, rng),
  ]
  return kinds[turn % kinds.length]()
}

function wordSession(lesson: Lesson, index: number, rng: Rng): Item[] {
  const words = lesson.words[index].items
  const pool = lesson.words.flatMap((g) => g.items)
  const items: Item[] = []
  const batch = 4
  for (let start = 0; start < words.length; ) {
    // Never leave a lonely single word for the last round.
    const size = words.length - start === batch + 1 ? batch + 1 : batch
    const group = words.slice(start, start + size)
    items.push(...group.map((word): Item => ({ t: "word", word })))
    items.push(...shuffle(group, rng).map((word, i) => recognise(word, pool, start + i, rng)))
    start += size
  }
  items.push(match(sample(distinctMeanings(words), 5, rng)))
  const mixed = shuffle(words, rng)
  const sentences = mixed.map((w) => order(w.ex, w.exFa, w.ea, rng, w.id)).filter(present).slice(0, 3)
  const rest = mixed.filter((w) => !sentences.some((s) => "wordId" in s && s.wordId === w.id))
  const finale: Made[] = [
    ...sentences,
    ...rest.slice(0, 2).map(typeWord),
    ...rest.slice(2, 4).map(dictation),
    ...rest.slice(4, 6).map((w) => speakLine(w.ex, w.exFa, w.ea, w.id)),
  ]
  return [...items, ...shuffle(finale, rng)]
}

export function grammarItem(x: GrammarExercise, rng: Rng, topic?: string): Made | null {
  switch (x.t) {
    case "gap":
      return {
        t: "choice",
        topic,
        ask: "جای خالی رو پر کن",
        prompt: x.q,
        hint: x.fa,
        reveal: x.a,
        options: shuffle([x.answer, ...x.options], rng).map((text) => ({ text })),
        answer: x.answer,
        solution: `{${x.q.replace("___", x.answer)}}`,
        why: x.why,
      }
    case "type":
      return {
        t: "type",
        topic,
        ask: "شکل درست رو بنویس",
        prompt: x.q,
        hint: x.fa,
        reveal: x.a,
        answer: x.answer,
        why: x.why,
      }
    case "pick":
      return {
        t: "choice",
        topic,
        ask: x.q,
        options: shuffle([x.answer, ...x.options], rng).map((text) => ({ text })),
        answer: x.answer,
        why: x.why,
      }
    case "order": {
      const made = order(x.de, x.fa, x.a, rng)
      return made && { ...made, topic }
    }
  }
}

function grammarSession(grammar: Grammar, rng: Rng): Item[] {
  const own = grammar.exercises.map((x) => grammarItem(x, rng, grammar.fa)).filter(present)
  const examples = grammar.blocks.filter((b) => b.t === "e")
  const extra = [
    ...examples.map((e) => order(e.de, e.fa, e.a, rng)),
    ...grammar.exercises.map((x) =>
      x.t === "gap" && x.a ? order(x.q.replace("___", x.answer).replace(/\s*\([^)]*\)/g, ""), x.fa, x.a, rng) : null,
    ),
  ]
    .filter(present)
    .slice(0, Math.max(0, 8 - own.length))
  // Easy to hard: choose, then build, then write from memory.
  const level = (item: Made) => (item.t === "choice" ? 0 : item.t === "order" ? 1 : 2)
  return [{ t: "explain", grammar }, ...[...own, ...extra].sort((a, b) => level(a) - level(b))]
}

function dialogSession(lesson: Lesson, rng: Rng): Item[] {
  const { dialog } = lesson
  const questions: Item[] = dialog.questions.map((q) => ({
    t: "choice",
    ask: q.q,
    options: shuffle([q.answer, ...q.options], rng).map((text) => ({ text })),
    answer: q.answer,
  }))
  const replies: Item[] = []
  for (let i = 1; i < dialog.lines.length && replies.length < 3; i++) {
    const [before, line] = [dialog.lines[i - 1], dialog.lines[i]]
    if (!before.de.includes("?") || line.de.length > 90) continue
    const others = sample(
      dialog.lines.filter((l) => l !== line && l !== before && l.name !== before.name && l.de.length <= 90),
      2,
      rng,
    )
    if (others.length < 2) continue
    replies.push({
      t: "choice",
      ask: "جواب این جمله کدومه؟",
      prompt: before.de,
      hint: before.fa,
      audio: before.a,
      reveal: line.a,
      options: shuffle([line, ...others], rng).map((l) => ({ text: l.de })),
      answer: line.de,
      solution: line.fa,
    })
  }
  const lines = shuffle(dialog.lines, rng)
  const orders = lines.map((l) => order(l.de, l.fa, l.a, rng)).filter(present).slice(0, 2)
  const speaking = lines
    .filter((l) => l.de.length < 60)
    .slice(0, 2)
    .map((l) => speakLine(l.de, l.fa, l.a))
  return [{ t: "dialog", dialog }, ...questions, ...replies, ...orders, ...speaking]
}

/** Other phrases with different meanings; "hello" appears more than once in some lessons. */
function otherPhrases(phrase: Phrase, all: readonly Phrase[], count: number, rng: Rng): Phrase[] {
  const seen = new Set([phrase.fa])
  return shuffle(all, rng)
    .filter((p) => !seen.has(p.fa) && Boolean(seen.add(p.fa)))
    .slice(0, count)
}

function phraseChoice(phrase: Phrase, all: readonly Phrase[], rng: Rng, listen: boolean): Made {
  const others = otherPhrases(phrase, all, 3, rng)
  return {
    t: "choice",
    ask: listen ? "گوش کن. یعنی چی؟" : "معنیش چیه؟",
    prompt: listen ? undefined : phrase.de,
    audio: phrase.a,
    options: shuffle([phrase, ...others], rng).map((p) => ({ text: p.fa })),
    answer: phrase.fa,
    solution: `{${phrase.de}}`,
    why: phrase.note,
  }
}

function phraseReverse(phrase: Phrase, all: readonly Phrase[], rng: Rng): Made {
  const others = otherPhrases(phrase, all, 2, rng)
  return {
    t: "choice",
    ask: "مثل یک آلمانی بگو",
    prompt: phrase.fa,
    reveal: phrase.a,
    options: shuffle([phrase, ...others], rng).map((p) => ({ text: p.de })),
    answer: phrase.de,
    why: phrase.note,
  }
}

function matchable(all: readonly Phrase[], rng: Rng): Phrase[] {
  const seen = new Set<string>()
  return shuffle(all, rng)
    .filter((p) => p.de.length < 40 && !seen.has(p.fa) && Boolean(seen.add(p.fa)))
    .slice(0, 4)
}

function alltagSession(lesson: Lesson, rng: Rng): Item[] {
  const all = lesson.alltag
  const items: Item[] = []
  for (let start = 0; start < all.length; start += 3) {
    const group = all.slice(start, start + 3)
    items.push(...group.map((phrase): Item => ({ t: "phrase", phrase })))
    items.push(...shuffle(group, rng).map((p, i) => phraseChoice(p, all, rng, i % 2 === 1)))
  }
  items.push(...sample(all, 3, rng).map((p) => phraseReverse(p, all, rng)))
  items.push({ t: "match", ask: "جفت‌ها رو پیدا کن", pairs: matchable(all, rng).map(({ de, fa, a }) => ({ de, fa, a })) })
  items.push(
    ...sample(all.filter((p) => !p.de.includes("...")), 2, rng).map((p) => speakLine(p.de, p.fa, p.a)),
  )
  return items
}

function soundSession(lesson: Lesson, rng: Rng): Item[] {
  const { sound } = lesson
  const hear = (item: SoundItem, clip: string): Made => ({
    t: "choice",
    ask: "کدوم رو شنیدی؟",
    audio: clip,
    options: shuffle([item, ...sample(sound.items.filter((s) => s.de !== item.de), 3, rng)], rng).map((s) => ({
      text: s.de,
      ipa: s.ipa,
    })),
    answer: item.de,
    solution: `{${item.de}} [${item.ipa}] ${item.fa}`,
  })
  const items = shuffle(sound.items, rng)
  return [
    { t: "sound", sound },
    ...items.slice(0, 3).map((s) => hear(s, s.a)),
    ...items.slice(0, 3).map((s) => speakLine(s.de, s.fa, s.a, undefined, s.ipa)),
    ...items.slice(3).map((s) => hear(s, s.a2)),
    ...items.slice(0, 4).map(
      (s): Made => ({
        t: "type",
        ask: "هرچی می‌شنوی بنویس",
        audio: s.a2,
        answer: s.de,
        solution: `{${s.de}}: ${s.fa}`,
      }),
    ),
    ...items.slice(3).map((s) => speakLine(s.de, s.fa, s.a, undefined, s.ipa)),
  ]
}

/** Test questions over one or more lessons: about two thirds words, one third grammar. */
export function examItems(lessons: readonly Lesson[], size: number, rng: Rng): Made[] {
  const words = lessons.flatMap((l) => l.words.flatMap((g) => g.items))
  const grammar = lessons.flatMap((l) => l.grammar.flatMap((g) => g.exercises.map((x) => ({ x, topic: g.fa }))))
  const grammarCount = Math.round(size / 3)
  const chosen = sample(words, size - grammarCount, rng)
  const wordItems = chosen.map((word, i): Made => {
    switch (i % 7) {
      case 0:
        return typeWord(word)
      case 1:
        return listenMeaning(word, words, rng)
      case 2:
        return article(word) ?? meaning(word, words, rng)
      case 3:
        return order(word.ex, word.exFa, word.ea, rng, word.id) ?? reverse(word, words, rng)
      case 4:
        return dictation(word)
      case 5:
        return reverse(word, words, rng)
      default:
        return meaning(word, words, rng)
    }
  })
  const grammarItems = shuffle(grammar, rng)
    .map(({ x, topic }) => grammarItem(x, rng, topic))
    .filter(present)
    .slice(0, grammarCount)
  return shuffle([...wordItems, ...grammarItems], rng)
}

export function buildSession(lesson: Lesson, kind: StepKind, index: number, rng: Rng): Item[] {
  switch (kind) {
    case "words":
      return wordSession(lesson, index, rng)
    case "grammar":
      return grammarSession(lesson.grammar[index], rng)
    case "dialog":
      return dialogSession(lesson, rng)
    case "alltag":
      return alltagSession(lesson, rng)
    case "sound":
      return soundSession(lesson, rng)
    case "exam":
      return examItems([lesson], 20, rng)
  }
}

/** New words of the "لغت" tab: see four, use them at once, then meet all of them again in another way. */
export function vocabSession(words: readonly Word[], pool: readonly Word[], index: NounIndex, rng: Rng): Item[] {
  const items: Item[] = []
  for (let start = 0; start < words.length; start += 4) {
    const group = words.slice(start, start + 4)
    items.push(...group.map((word): Item => ({ t: "word", word, clue: clueOf(word, index) ?? undefined })))
    items.push(...shuffle(group, rng).map((word) => article(word) ?? meaning(word, pool, rng)))
  }
  const again = shuffle(words, rng).map((word, i) => (i % 2 || !word.art ? reverse(word, pool, rng) : listenMeaning(word, pool, rng)))
  const plurals = shuffle(words, rng).map((word) => plural(word, rng)).filter(present).slice(0, 4)
  items.push(...shuffle([...again, ...plurals], rng))
  const pairs = sample(distinctMeanings(words), 5, rng)
  if (pairs.length >= 3) items.push(match(pairs))
  // Writing comes last, and only for words that are fun to type on a phone.
  items.push(...shuffle(words, rng).filter((w) => w.de.length <= 16 && !/[ .!?…]/.test(w.noun ?? w.de)).slice(0, 2).map(typeWord))
  return items
}

export const DRILL_SIZE = 15

/** One thing only, quickly: der, die, das or the plural. `words` come in order of need. */
export function drillItems(kind: "article" | "plural", words: readonly Word[], rng: Rng): Made[] {
  return words.map((word) => (kind === "article" ? article(word) : plural(word, rng))).filter(present).slice(0, DRILL_SIZE)
}

/** Review: the better a word is known, the harder the question. */
export function reviewItems(words: readonly { word: Word; box: number }[], pool: readonly Word[], rng: Rng): Made[] {
  return shuffle(words, rng).map(({ word, box }, i) => {
    if (box <= 1) return i % 2 ? listenMeaning(word, pool, rng) : meaning(word, pool, rng)
    if (box === 2) return i % 2 ? (article(word) ?? reverse(word, pool, rng)) : reverse(word, pool, rng)
    if (box === 3 && i % 2) return plural(word, rng) ?? dictation(word)
    if (box === 3) return order(word.ex, word.exFa, word.ea, rng, word.id) ?? dictation(word)
    return i % 2 ? typeWord(word) : dictation(word)
  })
}

export const isTeaching = (item: Item) =>
  item.t === "word" || item.t === "phrase" || item.t === "explain" || item.t === "dialog" || item.t === "sound"

export function clipsOf(item: Item): string[] {
  switch (item.t) {
    case "word":
      return [item.word.a, item.word.fa2, item.word.ea].filter((clip): clip is string => Boolean(clip))
    case "phrase":
      return [item.phrase.a]
    case "dialog":
      return item.dialog.lines.map((l) => l.a)
    case "sound":
      return item.sound.items.flatMap((s) => [s.a, s.a2])
    case "explain":
      return item.grammar.blocks.flatMap((b) => (b.t === "e" ? [b.a] : []))
    case "match":
      return item.pairs.map((p) => p.a)
    case "speak":
      return [item.audio]
    case "article":
    case "order":
      return [item.reveal]
    default:
      return [item.audio, item.reveal].filter(present)
  }
}
