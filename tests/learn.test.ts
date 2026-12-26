import { describe, expect, it } from "vitest"

import { checkTyped, speechScore } from "@/lib/learn/answers"
import { course, loadLesson, loadVocabulary, outline, stepsOf } from "@/lib/learn/course"
import { clueOf, pluralHint, pluralOf, pluralParts, shelves, wrongPlurals } from "@/lib/learn/nouns"
import {
  applySession,
  closeDraft,
  currentStep,
  dayKey,
  dueWords,
  emptyProgress,
  gradeWord,
  isStepDone,
  mergeProgress,
  nextStep,
  openDraft,
  parseProgress,
  saveDraft,
  skipExam,
  streak,
  totalXp,
  xpOn,
} from "@/lib/learn/progress"
import { buildSession, buildStep, drillItems, examItems, isTeaching, plural, reviewItems, seeded, tiles, vocabSession } from "@/lib/learn/session"
import type { Item } from "@/lib/learn/types"
import { drillGrades, newWords, wordsOf } from "@/lib/learn/vocab"

const NOW = new Date(2026, 11, 25, 18).getTime()
const DAY = 86_400_000

function assertSound(item: Item) {
  if (item.t === "choice") {
    const texts = item.options.map((o) => o.text)
    expect(texts, JSON.stringify(item)).toContain(item.answer)
    expect(new Set(texts).size, JSON.stringify(item)).toBe(texts.length)
    expect(texts.length).toBeGreaterThanOrEqual(3)
    expect(item.prompt ?? item.audio ?? item.ask).toBeTruthy()
  }
  if (item.t === "order") {
    expect([...item.tokens].sort()).toEqual([...item.answer.split(" ")].sort())
    expect(item.tokens.join(" ")).not.toBe(item.answer)
  }
  if (item.t === "match") {
    expect(item.pairs.length).toBeGreaterThanOrEqual(3)
    expect(new Set(item.pairs.map((p) => p.fa)).size).toBe(item.pairs.length)
    expect(new Set(item.pairs.map((p) => p.de)).size).toBe(item.pairs.length)
  }
  if (item.t === "type") expect(checkTyped(item.answer, item.answer, false).ok).toBe(true)
}

describe("course", () => {
  it("has 18 lessons, each ending in an exam", () => {
    expect(outline).toHaveLength(18)
    for (const lesson of outline) expect(stepsOf(lesson).at(-1)?.kind).toBe("exam")
    expect(new Set(course.map((s) => s.id)).size).toBe(course.length)
  })

  it("builds a valid session for every stop", async () => {
    for (const lesson of outline) {
      const data = await loadLesson(lesson.n)
      for (const step of stepsOf(lesson)) {
        for (let seed = 1; seed <= 5; seed++) {
          const items = buildStep(data, step, seeded(seed * 97 + lesson.n))
          const questions = items.filter((item) => !isTeaching(item))
          expect(questions.length, step.id).toBeGreaterThanOrEqual(step.kind === "grammar" ? 3 : 6)
          items.forEach(assertSound)
        }
      }
      expect(examItems([data], 20, seeded(3))).toHaveLength(20)
    }
  })

  it("groups every lesson into a few sections and an exam, ending in a form to fill in", async () => {
    for (const entry of outline) {
      const steps = stepsOf(entry)
      expect(steps.map((s) => s.kind), `lesson ${entry.n}`).toEqual(
        // Lesson 1 also teaches the numbers.
        entry.n === 1 ? ["alltag", "dialog", "words", "grammar", "form", "exam"] : ["alltag", "dialog", "grammar", "form", "exam"],
      )
      const lesson = await loadLesson(entry.n)
      const form = buildStep(lesson, steps.at(-2)!, seeded(1)).at(-1)
      expect(form?.t).toBe("form")
      if (form?.t === "form") expect(form.person).not.toBe(lesson.form?.people[0])
    }
  })

  it("keeps grammar tables readable from left to right, Persian last", async () => {
    for (const { n } of outline) {
      for (const block of (await loadLesson(n)).grammar.flatMap((topic) => topic.blocks)) {
        if (block.t !== "t") continue
        for (const row of block.rows) for (const cell of row.slice(0, -1)) expect(cell, `lesson ${n}`).not.toMatch(/[\u0600-\u06FF]/)
      }
    }
  })

  it("practises every size of number each time, against other numbers", async () => {
    const lesson = await loadLesson(1)
    const step = stepsOf(outline[0])[2]
    for (let seed = 1; seed <= 20; seed++) {
      const items = buildStep(lesson, step, seeded(seed))
      const topics = new Set(items.flatMap((item) => ("topic" in item && item.topic ? [item.topic] : [])))
      expect(topics).toEqual(new Set(lesson.grammar.slice(3).map((g) => g.fa)))
      for (const item of items) {
        if (item.t !== "choice" || !item.wordId || item.wordId === "1.die Zahl") continue
        const numbers = lesson.words.slice(4).flatMap((g) => g.items.flatMap((w) => [w.de, w.fa]))
        for (const option of item.options) expect(numbers).toContain(option.text)
      }
    }
  })

  it("asks new words of a section before known ones", async () => {
    const lesson = await loadLesson(1)
    const step = stepsOf(outline[0])[1]
    const all = [...lesson.words[2].items, ...lesson.words[3].items]
    const known = Object.fromEntries(all.slice(0, 16).map((w) => [w.id, { b: 3, due: 0, at: 0, miss: 0 }]))
    const asked = buildStep(lesson, step, seeded(4), known).flatMap((item) => ("wordId" in item && item.wordId ? [item.wordId] : []))
    expect(new Set(asked)).toEqual(new Set(all.slice(16).map((w) => w.id)))
  })

  it("teaches every word of a group before the session ends", async () => {
    const lesson = await loadLesson(2)
    const items = buildSession(lesson, "words", 0, seeded(1))
    const taught = items.flatMap((item) => (item.t === "word" ? [item.word.id] : []))
    expect(taught).toEqual(lesson.words[0].items.map((w) => w.id))
  })

  it("makes review questions for every box", async () => {
    const lesson = await loadLesson(5)
    const pool = lesson.words.flatMap((g) => g.items)
    for (let box = 0; box < 8; box++) reviewItems(pool.map((word) => ({ word, box })), pool, seeded(box)).forEach(assertSound)
  })

  it("keeps commas on their tile", () => {
    expect(tiles("Er kommt nicht, denn er ist krank.")).toEqual(["Er", "kommt", "nicht,", "denn", "er", "ist", "krank"])
  })
})

describe("vocabulary", async () => {
  const { lessons, all, index } = await loadVocabulary()
  const find = (de: string) => all.find((word) => word.de === de)!

  it("lists every word once, in eight lessons", () => {
    expect(lessons.map((l) => l.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(all.length).toBeGreaterThan(1200)
    expect(new Set(all.map((w) => w.id)).size).toBe(all.length)
  })

  it("gives every noun a plural with die, or says there is none", () => {
    for (const word of all.filter((w) => w.art && w.forms)) {
      expect(pluralOf(word) ?? pluralHint(word), word.de).toBeTruthy()
      expect(pluralParts(word).map((p) => p.text).join(""), word.de).toBe(pluralOf(word) ?? "")
      expect(wrongPlurals(word), word.de).not.toContain(pluralOf(word))
    }
  })

  it.each([
    ["die Wohnung", "ung"], ["das Mädchen", "chen"], ["der Kühlschrank", "compound"], ["der Montag", "time"],
    ["die Lehrerin", "in"], ["der Vater", "man"], ["die Mutter", "woman"], ["die Tasche", "e"], ["die Leute", "plural"],
    ["der Sport", undefined], ["das Ding", undefined], ["die Medizin", undefined], ["der Nobelpreis", undefined], ["die Strecke", "e"],
  ])("explains %s with %s", (de, key) => {
    expect(clueOf(find(de), index)?.key).toBe(key)
  })

  it("marks what is new in a plural", () => {
    const show = (de: string) => pluralParts(find(de)).map((p) => (p.changed ? `[${p.text}]` : p.text)).join("")
    expect(show("der Apfel")).toBe("[Ä]pfel")
    expect(show("das Museum")).toBe("Muse[en]")
    expect(show("der Lehrer")).toBe("Lehrer")
    expect(show("der Schrank")).toBe("Schr[ä]nk[e]")
  })

  it("puts every noun on exactly one shelf", () => {
    const nouns = all.filter((w) => w.art === "die")
    expect(shelves(nouns, index).flatMap((s) => s.words)).toHaveLength(nouns.length)
  })

  it("teaches a lesson to the end in valid sessions", () => {
    for (const lesson of lessons) {
      let p = emptyProgress()
      for (let round = 0; ; round++) {
        const words = newWords(lesson, p)
        if (words.length === 0) break
        expect(words.length).toBeGreaterThanOrEqual(4)
        const items = vocabSession(words, wordsOf(lesson), index, seeded(round + 1))
        items.forEach(assertSound)
        // Every word is asked, or it would come back as new for ever.
        const asked = new Set(items.flatMap((item) => ("wordId" in item && item.wordId ? [item.wordId] : [])))
        expect([...asked].sort()).toEqual(words.map((w) => w.id).sort())
        p = applySession(p, { accuracy: 1, xp: 1, words: Object.fromEntries([...asked].map((id) => [id, true])), now: NOW, device: "a" })
      }
      expect(Object.keys(p.words)).toHaveLength(wordsOf(lesson).length)
    }
  })

  it("asks valid plural, article and review questions for all words", () => {
    for (const word of all) {
      const made = plural(word, seeded(4))
      if (made) assertSound(made)
    }
    for (const lesson of lessons) {
      const pool = wordsOf(lesson)
      expect(drillItems("article", pool, seeded(2))).toHaveLength(15)
      expect(drillItems("plural", pool, seeded(2))).toHaveLength(15)
      for (let box = 0; box < 8; box++) reviewItems(pool.map((word) => ({ word, box })), pool, seeded(box)).forEach(assertSound)
    }
  })

  it("lets a drill only lower words that were taught", () => {
    const p = finishWords({ "1.ja": true, "1.nein": true })
    expect(drillGrades({ "1.ja": true, "1.nein": false, "1.x": false }, p)).toEqual({ "1.nein": false })
  })
})

const finishWords = (words: Record<string, boolean>) => applySession(emptyProgress(), { accuracy: 1, xp: 0, words, now: NOW, device: "a" })

describe("answers", () => {
  it.each([
    ["der Vater", "der Vater", true],
    ["Der vater", "der Vater", true],
    ["die Vater", "der Vater", false],
    ["Vater", "der Vater", false],
    ["die Strasse", "die Straße", true],
    ["die Muetter", "die Mütter", true],
    ["die Mutter", "die Mütter", false],
    ["der Kühlschrnk", "der Kühlschrank", true],
    ["ich möchte!", "Ich möchte", true],
    ["einhundert", "hundert", true],
    ["eintausend", "tausend", true],
    ["einzehn", "zehn", false],
    ["", "ja", false],
    ["schon", "schön", false],
  ])("%s for %s is %s", (given, answer, ok) => {
    expect(checkTyped(given, answer, true).ok).toBe(ok)
  })

  it("allows no typo in grammar endings", () => {
    expect(checkTyped("arbeite", "arbeitet", false).ok).toBe(false)
    expect(checkTyped("fährt", "fahrt", false).ok).toBe(false)
  })

  it("scores speech", () => {
    expect(speechScore("ich komme aus dem iran", "Ich komme aus dem Iran.")).toBe(1)
    expect(speechScore("guten tag", "Ich komme aus dem Iran.")).toBeLessThan(0.4)
  })
})

describe("progress", () => {
  const finish = (p = emptyProgress(), over = {}) =>
    applySession(p, { stepId: "1.w0", accuracy: 0.9, xp: 15, words: {}, now: NOW, device: "a", ...over })

  it("moves on after the exam, even with stops left out", () => {
    let p = finish(emptyProgress(), { stepId: "1.grammatik" })
    expect(currentStep(p)?.id).toBe("1.hallo")
    p = finish(p, { stepId: "1.x" })
    expect(currentStep(p)?.lesson).toBe(2)
  })

  it("moves on after a skipped exam without marking its stops as done", () => {
    const p = skipExam(emptyProgress(), 1, NOW)
    expect(currentStep(p)?.lesson).toBe(2)
    for (const step of stepsOf(outline[0])) expect(isStepDone(p, step.id)).toBe(false)
    const passed = finish(emptyProgress(), { stepId: "1.x" })
    expect(skipExam(passed, 1, NOW)).toBe(passed)
  })

  it("keeps work done before lessons had sections", () => {
    let p = emptyProgress()
    for (const key of ["g0", "g1"]) p = finish(p, { stepId: `1.${key}` })
    expect(isStepDone(p, "1.grammatik")).toBe(false)
    expect(isStepDone(finish(p, { stepId: "1.g2" }), "1.grammatik")).toBe(true)
  })

  it("spaces words out and brings missed ones back the same day", () => {
    const first = gradeWord(undefined, true, NOW)
    expect(first.b).toBe(1)
    expect(dayKey(first.due)).toBe(dayKey(NOW + DAY))
    expect(gradeWord(first, true, NOW + 1000).b).toBe(1)
    const second = gradeWord(first, true, first.due)
    expect(second.b).toBe(2)
    const missed = gradeWord(second, false, second.due)
    expect(missed.b).toBe(0)
    expect(missed.due - second.due).toBeLessThan(DAY)
    const p = finish(emptyProgress(), { words: { "1.ja": true, "1.nein": false } })
    expect(dueWords(p, NOW + 3600_000)).toEqual(["1.nein"])
  })

  it("counts the streak, forgiving an unfinished today", () => {
    let p = emptyProgress()
    for (const back of [1, 2, 3]) p = finish(p, { now: NOW - back * DAY })
    expect(streak(p, NOW)).toBe(3)
    expect(streak(finish(p), NOW)).toBe(4)
    expect(streak(p, NOW + DAY)).toBe(0)
  })

  it("merges two devices without losing or doubling work", () => {
    const phone = finish(emptyProgress(), { device: "phone", words: { "1.ja": true } })
    const laptop = finish(emptyProgress(), { device: "laptop", stepId: "1.g0", xp: 20, words: { "1.ja": false }, now: NOW + 5 })
    const merged = mergeProgress(phone, laptop)
    expect(xpOn(merged, NOW)).toBe(35)
    expect(Object.keys(merged.done).sort()).toEqual(["1.g0", "1.w0"])
    expect(merged.words["1.ja"].b).toBe(0)
    expect(mergeProgress(laptop, phone)).toEqual(merged)
    expect(mergeProgress(merged, phone)).toEqual(merged)
    expect(totalXp(merged)).toBe(35)
  })

  it("goes on where a session was left", async () => {
    const items = buildStep(await loadLesson(1), stepsOf(outline[0])[2], seeded(1))
    const draft = { at: NOW, items, queue: [...items.keys(), 0], reached: 4, replies: { 0: { ok: false }, 1: { ok: true, given: "bin" } } }
    let p = finish(emptyProgress(), { stepId: "1.hallo" })
    expect(nextStep(p, NOW)?.step.id).toBe("1.kurs")
    p = saveDraft(p, "1.grammatik", draft)
    expect(nextStep(p, NOW)).toMatchObject({ step: { id: "1.grammatik" }, draft: { reached: 4 } })
    expect(parseProgress(JSON.parse(JSON.stringify(p)))).toEqual(p)
    expect(openDraft(p, "1.grammatik", NOW + 31 * DAY)).toBeUndefined()
    // Finished on one device: the old copy of the other one doesn't bring it back.
    const closed = closeDraft(p, "1.grammatik", NOW + 1)
    for (const merged of [mergeProgress(p, closed), mergeProgress(closed, p)]) {
      expect(openDraft(merged, "1.grammatik", NOW + 2)).toBeUndefined()
      expect(nextStep(merged, NOW + 2)?.step.id).toBe("1.kurs")
    }
    // Practising a finished stop again doesn't move the train back.
    expect(nextStep(saveDraft(closed, "1.hallo", draft), NOW)?.step.id).toBe("1.kurs")
    for (let i = 0; i < 6; i++) p = saveDraft(p, `2.w${i}`, { ...draft, at: NOW + i })
    expect(Object.values(p.drafts).filter((d) => d.items)).toHaveLength(3)
  })

  it("drops a damaged unfinished session", () => {
    const broken = { at: 1, items: [{ t: "choice" }], queue: [0, 7], reached: 0, replies: {} }
    expect(parseProgress({ v: 1, drafts: { "1.x": broken, "1.d": { at: 1 } } }).drafts).toEqual({ "1.d": { at: 1 } })
  })

  it("survives damaged storage", () => {
    expect(parseProgress("x")).toEqual(emptyProgress())
    const p = parseProgress({ v: 1, done: { a: 3, "1.w0": { at: 1, acc: 1 } }, words: null, days: { x: { a: "1" } }, settings: { goal: 7 } })
    expect(Object.keys(p.done)).toEqual(["1.w0"])
    expect(p.days).toEqual({})
    expect(p.settings.goal).toBe(20)
    const good = finish()
    expect(parseProgress(JSON.parse(JSON.stringify(good)))).toEqual(good)
  })
})
