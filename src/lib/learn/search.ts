import { toSearchKey } from "@/lib/persian"

import type { DictionaryWord } from "./course"

const germanKey = (text: string) =>
  text.toLowerCase().replace(/ß/g, "ss").replace(/ä|ae/g, "a").replace(/ö|oe/g, "o").replace(/ü|ue/g, "u")

/** Words that contain the query in German (dots optional) or Persian; matches at the start of a word come first. */
export function searchWords(words: readonly DictionaryWord[], query: string): DictionaryWord[] {
  const de = germanKey(query)
  const fa = toSearchKey(query)
  return words
    .map((word) => ({ word, de: germanKey(`${word.de} ${word.forms ?? ""}`), fa: toSearchKey(word.fa) }))
    .filter((entry) => entry.de.includes(de) || entry.fa.includes(fa))
    .sort((a, b) => Number(starts(b, de, fa)) - Number(starts(a, de, fa)))
    .map((entry) => entry.word)
}

const starts = (entry: { de: string; fa: string }, de: string, fa: string) => ` ${entry.de}`.includes(` ${de}`) || ` ${entry.fa}`.includes(` ${fa}`)
