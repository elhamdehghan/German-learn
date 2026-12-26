// Compiles content/*.txt into the JSON the app loads, and lists every sentence that needs audio.
// Format of the text files: see content/README.md
import { createHash } from "node:crypto"
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const root = new URL("..", import.meta.url).pathname
const outDir = join(root, "src/content/generated")
mkdirSync(outDir, { recursive: true })

const problems = []
const audio = new Map()
const PERSIAN = /[\u0600-\u06FF]/
// Numbers said on their own use Thorsten: Kerstin's "zwei", "acht" or "fünf" can't be told apart without a sentence.
const NUMBER_WORD = /\([۰-۹٬]+\)$/
const NUMBER_GAP = /\(\{?\d[\d.]*\d\}?\)$/

function clip(text, voice = "m") {
  const say = text
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/…|\.\.\./g, "")
    .replace(/\s+([.,!?])/g, "$1")
    .trim()
  if (PERSIAN.test(say)) return undefined
  const id = createHash("sha1").update(`${voice}|${say}`).digest("hex").slice(0, 10)
  audio.set(id, { id, voice, text: say })
  return id
}

function parse(file) {
  const lines = readFileSync(join(root, "content", file), "utf8").split("\n")
  const lesson = { words: [], grammar: [], alltag: [] }
  let mode = ""
  let grammar = null
  lines.forEach((raw, index) => {
    const line = raw.trim()
    if (!line) return
    const where = `${file}:${index + 1}`
    const fail = (message) => problems.push(`${where} ${message}: ${line}`)
    const need = (parts, count) => {
      if (parts.length !== count) fail(`expected ${count} fields, got ${parts.length}`)
      return parts
    }
    if (/[يك]/.test(line)) fail("Arabic ي or ك")

    if (line.startsWith("@")) {
      const [tag] = line.split(" ", 1)
      const parts = line.slice(tag.length).trim().split("|")
      mode = tag
      if (tag === "@lesson") {
        const [n, level, de, fa, goal, city] = need(parts, 6)
        Object.assign(lesson, { n: Number(n), level, de, fa, goal, city })
      } else if (tag === "@w") lesson.words.push({ title: parts[0], items: [] })
      else if (tag === "@g") {
        const [de, fa] = need(parts, 2)
        grammar = { de, fa, blocks: [], exercises: [] }
        lesson.grammar.push(grammar)
      } else if (tag === "@d") {
        const [title, scene] = need(parts, 2)
        lesson.dialog = { title, scene, lines: [], questions: [] }
      } else if (tag === "@s") {
        const [title, tip] = need(parts, 2)
        lesson.sound = { title, tip, items: [] }
      } else if (tag === "@section") {
        const [key, kind, title, goal, list] = need(parts, 5)
        if (!["words", "alltag", "dialog", "grammar", "form"].includes(kind)) fail("unknown kind of section")
        lesson.sections ??= []
        lesson.sections.push({ key, kind, title, goal, parts: list.split(",") })
      } else if (tag === "@f") {
        const [de, fa] = need(parts, 2)
        lesson.form = { de, fa, labels: [], people: [] }
      } else if (tag !== "@a") fail("unknown section")
      return
    }

    if (mode === "@w") {
      const [de, forms, fa, ex, exFa] = need(line.split("|"), 5)
      const group = lesson.words.at(-1)
      const article = /^(der|die|das) (.+)$/.exec(de)
      if (!fa || !ex || !exFa) fail("empty field")
      if (PERSIAN.test(de) || PERSIAN.test(ex)) fail("Persian text in a German field")
      const number = NUMBER_WORD.test(fa)
      const voice = !number && group.items.length % 3 === 2 ? "f" : "m"
      const word = {
        id: `${lesson.n}.${de}`,
        de,
        ...(article ? { art: article[1], noun: article[2] } : {}),
        ...(forms ? { forms } : {}),
        fa,
        ex,
        exFa,
        a: clip(de, voice),
        ea: clip(ex, (number ? group.items.length % 3 !== 2 : voice === "m") ? "f" : "m"),
      }
      if (forms && !forms.startsWith("(")) word.fa2 = clip(forms, voice)
      if (lesson.words.some((g) => g.items.some((w) => w.de === de))) fail("duplicate word")
      group.items.push(word)
    } else if (mode === "@g") {
      const kind = line.slice(0, 2).trim()
      const rest = line.slice(line.indexOf(" ") + 1)
      const last = grammar.blocks.at(-1)
      if (kind === "p" || kind === "n") grammar.blocks.push({ t: kind, text: rest })
      else if (kind === "t") grammar.blocks.push({ t: "t", head: line.slice(2).split("|"), rows: [] })
      else if (kind === "r") {
        const cells = line.slice(2).split("|")
        if (last?.t !== "t") return fail("row without table")
        if (cells.length > last.head.length) fail("row wider than its header")
        while (cells.length < last.head.length) cells.push("")
        last.rows.push(cells)
      } else if (kind === "e") {
        const [de, fa] = need(rest.split("|"), 2)
        grammar.blocks.push({ t: "e", de, fa, a: clip(de, grammar.blocks.length % 2 ? "f" : "m") })
      } else if (kind === "x") {
        const [type, ...f] = rest.split("|")
        const number = type === "hear" || NUMBER_GAP.test(f[0])
        const voice = !number && grammar.exercises.length % 2 ? "f" : "m"
        if (type === "gap") {
          const [q, answer, wrong, fa, why] = need(f, 5)
          const options = wrong.split(",").map((s) => s.trim())
          if (!q.includes("___")) fail("no gap")
          if (new Set([answer, ...options]).size !== 4) fail("needs 4 different options")
          grammar.exercises.push({ t: "gap", q, answer, options, fa, why, a: clip(q.replace("___", answer), voice) })
        } else if (type === "type") {
          const [q, answer, fa, why] = need(f, 4)
          if (!q.includes("___")) fail("no gap")
          grammar.exercises.push({ t: "type", q, answer, fa, why, a: clip(q.replace("___", answer), voice) })
        } else if (type === "order") {
          const [de, fa] = need(f, 2)
          grammar.exercises.push({ t: "order", de, fa, a: clip(de, voice) })
        } else if (type === "pick") {
          const [q, answer, wrong, why] = need(f, 4)
          const options = wrong.split(";").map((s) => s.trim())
          if (options.includes(answer)) fail("answer repeated in options")
          grammar.exercises.push({ t: "pick", q, answer, options, why })
        } else if (type === "hear") {
          const [de, answer, wrong, why] = need(f, 4)
          const options = wrong.split(";").map((s) => s.trim())
          if (new Set([answer, ...options]).size !== 4) fail("needs 4 different options")
          grammar.exercises.push({ t: "hear", de, answer, options, why, a: clip(de, voice) })
        } else fail("unknown exercise")
      } else fail("unknown grammar line")
    } else if (mode === "@d") {
      if (line.startsWith("q|")) {
        const [, q, answer, wrong] = need(line.split("|"), 4)
        const options = wrong.split(";").map((s) => s.trim())
        if (options.length !== 2 || options.includes(answer)) fail("needs 2 wrong options")
        lesson.dialog.questions.push({ q, answer, options })
      } else {
        const match = /^([fm]) (.+)$/.exec(line)
        if (!match) return fail("unknown dialog line")
        const [name, de, fa] = need(match[2].split("|"), 3)
        lesson.dialog.lines.push({ v: match[1], name, de, fa, a: clip(de, match[1]) })
      }
    } else if (mode === "@a") {
      const [de, fa, note] = need(line.split("|"), 3)
      lesson.alltag.push({ de, fa, note, a: clip(de, lesson.alltag.length % 2 ? "f" : "m") })
    } else if (mode === "@s") {
      const [de, ipa, fa] = need(line.split("|"), 3)
      lesson.sound.items.push({ de, ipa, fa, a: clip(de, "m"), a2: clip(de, "f") })
    } else if (mode === "@f") {
      const { labels, people } = lesson.form
      const kind = line.slice(0, 2)
      const rest = line.slice(2).split("|")
      if (kind === "l ") {
        const [de, fa, type] = need(rest, 3)
        if (!["text", "number", "tel", "email"].includes(type)) fail("unknown kind of field")
        labels.push({ de, fa, type })
      } else if (kind === "p ") {
        const [text, fa] = need(rest, 2)
        people.push({ text, fa, values: [] })
      } else if (kind === "v " && people.length) {
        const person = people.at(-1)
        person.values = need(rest, labels.length)
        for (const value of rest) if (!person.text.includes(value)) fail(`"${value}" is not in the text`)
      } else fail("unknown form line")
    }
  })
  // Without sections the order of the stops counts on four groups.
  if (lesson.words.length < 4 || (lesson.words.length > 4 && !lesson.sections)) problems.push(`${file} has ${lesson.words.length} word groups`)
  if (lesson.form && (lesson.form.people.length < 2 || lesson.form.people.some((p) => !p.values.length))) {
    problems.push(`${file} needs a sample form and one to fill in`)
  }
  if (lesson.sections) {
    const have = [
      ...lesson.words.map((_, i) => `w${i}`),
      ...lesson.grammar.map((_, i) => `g${i}`),
      ...["d", "a", "s"],
      ...(lesson.form ? ["f"] : []),
    ]
    const used = lesson.sections.flatMap((s) => s.parts)
    if ([...have].sort().join() !== [...used].sort().join()) problems.push(`${file} sections must use each of ${have} once`)
  }
  if (!lesson.dialog || lesson.alltag.length < 5 || !lesson.sound) problems.push(`${file} is missing a section`)
  return lesson
}

const lessons = readdirSync(join(root, "content"))
  .filter((name) => /^\d\d\.txt$/.test(name))
  .sort()
  .map(parse)

if (problems.length) {
  console.error(problems.join("\n"))
  process.exit(1)
}

const outline = lessons.map((l) => ({
  n: l.n,
  level: l.level,
  de: l.de,
  fa: l.fa,
  goal: l.goal,
  city: l.city,
  words: l.words.map((g) => ({ title: g.title, count: g.items.length })),
  grammar: l.grammar.map((g) => ({ de: g.de, fa: g.fa })),
  dialog: l.dialog.title,
  sound: l.sound.title,
  ...(l.sections && { sections: l.sections }),
}))
const dictionary = lessons.flatMap((l) => l.words.flatMap((g) => g.items.map((w) => ({ ...w, n: l.n }))))

const write = (name, data) => writeFileSync(join(outDir, name), JSON.stringify(data) + "\n")
lessons.forEach((l) => write(`l${String(l.n).padStart(2, "0")}.json`, l))
write("outline.json", outline)
write("dictionary.json", dictionary)
writeFileSync(join(root, "content/audio.json"), JSON.stringify([...audio.values()], null, 0) + "\n")

const count = (pick) => lessons.reduce((sum, l) => sum + pick(l), 0)
console.log(
  `${lessons.length} lessons, ${dictionary.length} words, ${count((l) => l.grammar.length)} grammar topics, ` +
    `${count((l) => l.grammar.reduce((s, g) => s + g.exercises.length, 0))} grammar exercises, ${audio.size} audio clips`,
)
