/** Answer checking. Forgiving about typing, strict about grammar. */

function tidy(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[’‘`´]/g, "'")
    .replace(/[„“”"«»]/g, "")
    .replace(/[.,!?;:…]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

/** Folds spellings a phone keyboard without umlauts produces: Strasse, schoen, moechten. */
function fold(text: string): string {
  return tidy(text)
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
}

const bare = (text: string) => tidy(text).toLowerCase().normalize("NFD").replace(/\u0308/g, "")

function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const current = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1))
      previous = current
    }
  }
  return row[b.length]
}

export type Verdict = { ok: boolean; note?: string }

const ARTICLE = /^(der|die|das) /

/**
 * @param lenient whole words and sentences may contain one typo; grammar endings may not.
 */
export function checkTyped(given: string, answer: string, lenient: boolean): Verdict {
  const a = tidy(given)
  const b = tidy(answer)
  if (!a) return { ok: false }
  if (a === b) return { ok: true }
  if (a.toLowerCase() === b.toLowerCase()) {
    // A sentence may start small, but a noun may not.
    return { ok: true, note: "به حروف بزرگ دقت کن: در آلمانی اسم‌ها با حرف بزرگ نوشته می‌شوند." }
  }
  if (fold(a) === fold(b)) return { ok: true, note: `شکل درستش با حروف آلمانی: {${answer}}` }
  // hundert and einhundert are the same number, and so are tausend and eintausend.
  if (/^(hundert|tausend)/.test(b) && fold(a) === `ein${fold(b)}`) return { ok: true, note: `کوتاه‌ترش هم درست است: {${answer}}` }
  // Leaving out the dots can make another word (schon, schön), so it isn't accepted as a typo.
  if (bare(a) === bare(b)) return { ok: false, note: `نقطه‌ها معنی را عوض می‌کنند: {${answer}}` }
  if (!lenient) return { ok: false }
  const articleA = ARTICLE.exec(fold(a))?.[1]
  const articleB = ARTICLE.exec(fold(b))?.[1]
  if (articleB && articleA && articleA !== articleB) {
    return fold(a).slice(4) === fold(b).slice(4)
      ? { ok: false, note: `کلمه درست است، ولی آرتیکلش {${articleB}} است.` }
      : { ok: false }
  }
  if (articleB && !articleA && fold(a) === fold(b).slice(4)) {
    return { ok: false, note: `آرتیکل را جا انداختی: {${answer}}` }
  }
  const longest = Math.max(a.length, b.length)
  if (longest >= 6 && distance(fold(a), fold(b)) <= (longest >= 16 ? 2 : 1)) {
    return { ok: true, note: `یک غلط تایپی کوچک داشتی: {${answer}}` }
  }
  return { ok: false }
}

/** 0..1: how much of the sentence speech recognition picked up. */
export function speechScore(heard: string, wanted: string): number {
  const a = fold(heard)
  const b = fold(wanted)
  if (!a || !b) return 0
  const whole = 1 - distance(a, b) / Math.max(a.length, b.length)
  const words = b.split(" ")
  const said = new Set(a.split(" "))
  const hits = words.filter((word) => said.has(word)).length / words.length
  return Math.max(whole, hits, 0)
}

