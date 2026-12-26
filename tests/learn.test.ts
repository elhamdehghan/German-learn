import { describe, expect, it } from "vitest"

import { checkTyped, speechScore } from "@/lib/learn/answers"
import { course, loadLesson, outline, stepsOf } from "@/lib/learn/course"
import {
  applySession,
  applySkip,
  currentStep,
  dayKey,
  dueWords,
  emptyProgress,
  gradeWord,
  isStepOpen,
  mergeProgress,
  parseProgress,
  streak,
  totalXp,
  xpOn,
} from "@/lib/learn/progress"
import { buildSession, examItems, isTeaching, reviewItems, seeded, tiles } from "@/lib/learn/session"
import type { Item } from "@/lib/learn/types"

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
          const items = buildSession(data, step.kind, step.index, seeded(seed * 97 + lesson.n))
          const questions = items.filter((item) => !isTeaching(item))
          expect(questions.length, step.id).toBeGreaterThanOrEqual(step.kind === "grammar" ? 3 : 6)
          items.forEach(assertSound)
        }
      }
      expect(examItems([data], 20, seeded(3))).toHaveLength(20)
    }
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

  it("opens every stop of a lesson at once", () => {
    let p = emptyProgress()
    for (const step of stepsOf(outline[0])) expect(isStepOpen(p, step.id)).toBe(true)
    expect(isStepOpen(p, "2.w0")).toBe(false)
    expect(isStepOpen(p, "1.nope")).toBe(false)
    p = finish(p, { stepId: "1.g0" })
    expect(currentStep(p)?.id).toBe("1.w0")
  })

  it("opens the next lesson with the exam, even with stops left out", () => {
    const p = finish(emptyProgress(), { stepId: "1.x" })
    for (const step of stepsOf(outline[1])) expect(isStepOpen(p, step.id)).toBe(true)
    expect(isStepOpen(p, "3.w0")).toBe(false)
    expect(currentStep(p)?.id).toBe("2.w0")
  })

  it("opens a lesson with a skip test", () => {
    const p = applySkip(emptyProgress(), 5, NOW)
    expect(currentStep(p)?.id).toBe("5.w0")
    expect(isStepOpen(p, "2.d")).toBe(true)
    expect(isStepOpen(p, "5.g0")).toBe(true)
    expect(isStepOpen(p, "6.w0")).toBe(false)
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
