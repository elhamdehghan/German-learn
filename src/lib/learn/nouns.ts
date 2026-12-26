import type { Article, Word } from "./types"

/** Why a noun has its article. Nouns with the same clue are learned as one group, not one by one. */
export type Clue = {
  key: string
  /** Persian with German in braces, short enough for a heading. */
  title: string
  text: string
}

type Rule = { key: string; art: Article; test: (noun: string) => boolean; title: string; text: string }

const ends = (...endings: string[]) => {
  const pattern = new RegExp(`(${endings.join("|")})$`)
  return (noun: string) => pattern.test(noun)
}
const among = (list: string) => {
  const nouns = new Set(list.split(" "))
  return (noun: string) => nouns.has(noun)
}

const isFeminine = (noun: string) => /[a-zäöüß]in$/.test(noun) && noun !== "Medizin"

/** From the surest to the loosest. The texts say how sure a rule is; each one also has to fit the noun's own article. */
const RULES: Rule[] = [
  {
    key: "time",
    art: "der",
    test: among(
      "Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonnabend Sonntag Januar Februar März April Mai Juni Juli August September Oktober November Dezember Frühling Sommer Herbst Winter",
    ),
    title: "روز، ماه و فصل",
    text: "همهٔ روزهای هفته، ماه‌ها و فصل‌ها {der} هستند. بدون استثنا.",
  },
  { key: "in", art: "die", test: isFeminine, title: "زن‌ها با {-in}", text: "به اسمِ مرد {-in} اضافه کن تا زن شود. همیشه {die} و جمعش همیشه {-innen}." },
  { key: "ung", art: "die", test: ends("ung"), title: "پایان {-ung}", text: "اسم‌هایی که با {-ung} از فعل ساخته می‌شوند {die} هستند. جمعشان {-ungen} است." },
  { key: "heit", art: "die", test: ends("heit", "keit", "schaft"), title: "پایان {-heit}، {-keit}، {-schaft}", text: "این سه پایان همیشه {die} می‌سازند. جمعشان {-en} می‌گیرد." },
  { key: "ion", art: "die", test: ends("ion", "tät"), title: "پایان {-ion} و {-tät}", text: "کلمه‌های بین‌المللی با این پایان‌ها تقریباً همیشه {die} هستند. جمعشان {-en} می‌گیرد." },
  { key: "ie", art: "die", test: ends("ie", "ik", "ei", "[^o]ur"), title: "پایان {-ie}، {-ik}، {-ei}، {-ur}", text: "بیشترِ کلمه‌های این شکلی {die} هستند، مثل رشته‌های دانشگاهی." },
  { key: "chen", art: "das", test: ends("chen", "lein"), title: "کوچولوها با {-chen}", text: "{-chen} هر چیزی را کوچک و {das} می‌کند. برای همین {Mädchen} هم {das} است. جمعش عوض نمی‌شود." },
  { key: "um", art: "das", test: ends("um", "ment"), title: "پایان {-um} و {-ment}", text: "این کلمه‌ها از لاتین آمده‌اند و بیشترشان {das} هستند. جمع خیلی از {-um}ها {-en} دارد: {Museum}، {Museen}." },
  { key: "verb", art: "das", test: among("Essen Mittagessen Abendessen Leben Treffen Unternehmen Mutterunternehmen"), title: "فعلی که اسم شده", text: "هر مصدری که با حرف بزرگ اسم شود {das} است: {treffen} می‌شود {das Treffen}." },
  { key: "ing", art: "das", test: (noun) => /ing$/.test(noun) && noun !== "Ding", title: "پایان {-ing}", text: "کلمه‌های انگلیسی با {-ing} در آلمانی {das} می‌شوند و جمعشان {-s} می‌گیرد." },
  { key: "ge", art: "das", test: among("Gebäude Gericht Gespräch Gedicht Gefühl Geschenk Gemüse"), title: "شروع با {Ge-}", text: "خیلی از اسم‌هایی که با {Ge-} شروع می‌شوند {das} هستند. قطعی نیست، ولی کمک می‌کند." },
]

const PERSON =
  "Vater Großvater Urgroßvater Sohn Bruder Onkel Neffe Schwager Enkel Urenkel Junge Mensch Single Gast Freund Kunde Kollege Kommilitone Student Studierende Arzt Zahnarzt Jurist Architekt Patient Koch Wirt Betriebswirt Bauer Werbefachmann Interessent Triathlet Berufstätige Verwandte Bekannte Deutsche König Fan Profi Organisator Professor Ingenieur Wohnheimtutor Ungar Nachbar"
const isMan = among(PERSON)

const isWoman = among("Mutter Großmutter Urgroßmutter Tochter Schwester Tante Nichte Studierende Deutsche Berufstätige Verwandte Bekannte Werbefachfrau")

/** End like another noun of the list, but aren't made of it (Sport and Ort). */
const NOT_COMPOUND = among("Nobelpreis Sport Strecke Waschprogramm")

export type NounIndex = { compounds: Map<string, Word>; men: Set<string> }

/** Looks through the whole word list once: which nouns are parts of others, and which have a feminine form. */
export function indexNouns(words: readonly Word[]): NounIndex {
  const nouns = words.filter((word) => word.noun && word.art)
  const byNoun = new Map(nouns.map((word) => [word.noun!.toLowerCase(), word]))
  const compounds = new Map<string, Word>()
  for (const word of nouns) {
    if (NOT_COMPOUND(word.noun!)) continue
    const noun = word.noun!.toLowerCase().replace(/-/g, "")
    // The longest part wins: Postleitzahl is a Zahl.
    for (let start = 2; start <= noun.length - 3; start++) {
      const part = byNoun.get(noun.slice(start))
      if (!part || part.art !== word.art) continue
      compounds.set(word.id, part)
      break
    }
  }
  const umlautless = (noun: string) => noun.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/Ä/g, "A")
  const women = new Set(nouns.filter((w) => w.art === "die" && isFeminine(w.noun!)).map((w) => umlautless(w.noun!.slice(0, -2))))
  const men = new Set<string>()
  for (const word of nouns) {
    if (word.art === "der" && (isMan(word.noun!) || women.has(umlautless(word.noun!).replace(/e$/, "")) || women.has(umlautless(word.noun!)))) men.add(word.id)
  }
  return { compounds, men }
}

export function clueOf(word: Word, index: NounIndex): Clue | null {
  if (!word.art || !word.noun) return null
  const { art, noun } = word
  if (word.forms === "(nur Plural)") {
    return { key: "plural", title: "همیشه جمع", text: "این‌ها تکی ندارند، و جمع در آلمانی همیشه {die} است." }
  }
  for (const rule of RULES) if (rule.art === art && rule.test(noun)) return rule
  if (index.men.has(word.id)) {
    return { key: "man", title: "مردها و شغل‌هایشان", text: "آدمِ مرد {der} است: پدر، برادر، و هر شغلی که زنش {-in} می‌گیرد." }
  }
  if (art === "die" && isWoman(noun)) {
    return { key: "woman", title: "زن‌ها", text: "آدمِ زن {die} است، با هر پایانی: {die Mutter}، {die Tante}." }
  }
  const part = index.compounds.get(word.id)
  if (part) {
    return { key: "compound", title: "کلمه‌های مرکب", text: `در کلمهٔ مرکب، آرتیکل و جمع را تکهٔ آخر تعیین می‌کند. اینجا: {${part.de}}.` }
  }
  if (art === "der" && /er$/.test(noun)) {
    return { key: "er", title: "پایان {-er}", text: "وسیله‌ها و چیزهایی که با {-er} تمام می‌شوند بیشتر وقت‌ها {der} هستند و جمعشان عوض نمی‌شود." }
  }
  if (art === "die" && /e$/.test(noun)) {
    return { key: "e", title: "پایان {-e}", text: "بیشترِ چیزهایی که با {-e} تمام می‌شوند {die} هستند. جمعشان فقط یک {-n} می‌گیرد." }
  }
  return null
}

/** Same clue for a whole shelf, so the text can't name one word. */
export const COMPOUND_SHELF = "آرتیکل و جمع را همیشه تکهٔ آخر تعیین می‌کند. {der Schrank} را بلد باشی، {der Kühlschrank} هم {der} است."

const KEEP_LAST = "zz"
export type Shelf<W extends Word = Word> = { key: string; title: string; text: string; words: W[] }

/** Nouns of one article, sorted into groups that share a clue. What is left has to be learned by heart. */
export function shelves<W extends Word>(words: readonly W[], index: NounIndex): Shelf<W>[] {
  const groups = new Map<string, Shelf<W>>()
  for (const word of words) {
    const clue = clueOf(word, index)
    const key = clue?.key ?? KEEP_LAST
    const group = groups.get(key) ?? {
      key,
      title: clue?.title ?? "این‌ها قانون ندارند",
      text: key === "compound" ? COMPOUND_SHELF : (clue?.text ?? "این‌ها را با رنگ و صدا حفظ کن: همیشه با آرتیکل بلند بگو، هیچ‌وقت تنها."),
      words: [],
    }
    group.words.push(word)
    groups.set(key, group)
  }
  return [...groups.values()].sort((a, b) => Number(a.key === KEEP_LAST) - Number(b.key === KEEP_LAST) || b.words.length - a.words.length)
}

/** The plural without its article, or null for nouns that have only one number. */
export function pluralOf(word: Word): string | null {
  return word.noun && word.forms?.startsWith("die ") ? word.forms.slice(4) : null
}

const plain = (text: string) => text.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/Ä/g, "A").replace(/Ö/g, "O").replace(/Ü/g, "U")
const umlauts = (text: string) => (text.match(/[äöüÄÖÜ]/g) ?? []).length

/** What happens to a noun in the plural, in one Persian sentence. */
export function pluralHint(word: Word): string | null {
  const plural = pluralOf(word)
  if (word.forms === "(nur Singular)") return "این کلمه جمع ندارد."
  if (word.forms === "(nur Plural)") return "این کلمه همیشه جمع است."
  if (!plural || !word.noun) return null
  const dots = umlauts(plural) > umlauts(word.noun)
  if (plural === word.noun) return word.art === "die" ? "جمعش عوض نمی‌شود." : "خودِ کلمه عوض نمی‌شود؛ فقط آرتیکل {die} می‌شود."
  if (!plain(plural).startsWith(plain(word.noun))) return "جمعش بی‌قاعده است؛ همین شکل را حفظ کن."
  const ending = plural.slice(word.noun.length)
  if (!ending) return "فقط دو نقطه می‌گیرد."
  return dots ? `دو نقطه می‌گیرد، به‌علاوهٔ {-${ending}}.` : `{-${ending}} می‌گیرد.`
}

/** The plural in pieces; `changed` marks the letters the singular doesn't have. */
export function pluralParts(word: Word): { text: string; changed: boolean }[] {
  const plural = pluralOf(word) ?? ""
  const parts: { text: string; changed: boolean }[] = []
  let broken = false
  ;[...plural].forEach((letter, i) => {
    const own = word.noun?.[i]
    // After the first really different letter (Museum, Museen) everything counts as the ending.
    if (own === undefined || plain(own) !== plain(letter)) broken = true
    const changed = broken || own !== letter
    const last = parts.at(-1)
    if (last && last.changed === changed) last.text += letter
    else parts.push({ text: letter, changed })
  })
  return parts
}

/** The last a, o, u or au of the stem gets its dots. */
export function withUmlaut(noun: string): string | null {
  const match = /^(.*?)(au|a|o|u)([^aou]*)$/i.exec(noun)
  if (!match || /[äöü]/i.test(match[3])) return null
  const dots: Record<string, string> = { au: "äu", Au: "Äu", a: "ä", o: "ö", u: "ü", A: "Ä", O: "Ö", U: "Ü" }
  const vowel = dots[match[2]]
  return vowel ? match[1] + vowel + match[3] : null
}

/** Plurals a learner could guess, the likeliest first; none is the real one. */
export function wrongPlurals(word: Word): string[] {
  const plural = pluralOf(word)
  if (!plural || !word.noun) return []
  const { noun } = word
  // Loanwords and fixed endings never take dots, so a dotted guess would look silly.
  const dotted = /(um|ung|in|ion|tät|eur|or|er|ment)$/.test(noun) ? null : withUmlaut(noun)
  const vowel = /e$/.test(noun)
  const light = /e[lrn]$/.test(noun)
  const guesses = vowel
    ? [noun + "s", noun, noun + "n", dotted, noun + "r"]
    : light
      ? [noun + "n", noun + "s", noun, dotted, noun + "e"]
      : [dotted && dotted + "e", noun + "en", noun + "s", noun + "e", dotted && dotted + "er", noun, noun + "er"]
  return [...new Set(guesses)].filter((guess): guess is string => Boolean(guess) && guess !== plural)
}
