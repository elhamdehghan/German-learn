import { course, findStep, outline, stepsOf } from "./course"
import type { Item, Reply, Step } from "./types"

/** Everything that is saved about the learner. Kept in localStorage and, with an account, in Supabase. */
export type WordState = {
  /** Leitner box, 0 (just missed) to 7 (known for good). */
  b: number
  /** Next review, epoch ms. */
  due: number
  /** Last answer, epoch ms. The newer one wins when two devices are merged. */
  at: number
  miss: number
}
/** XP per device, so two devices used on the same day add up when they are merged. */
export type DayState = Record<string, number>
/** A session that was left halfway: its questions and every answer so far, enough to go on at the same screen. */
export type Draft = {
  at: number
  items: Item[]
  /** Order of the questions, with missed ones added again at the end. */
  queue: number[]
  /** The furthest screen opened. */
  reached: number
  /** By position in the queue. */
  replies: Record<number, Reply>
}
/** Without questions it only says when the session ended, so an old copy from another device doesn't bring it back. */
export type DraftEntry = Draft | { at: number; items?: undefined }
export type Settings = { goal: number; sound: boolean; speak: boolean; at: number }
export type Progress = {
  v: 1
  done: Record<string, { at: number; acc: number }>
  /** Lessons passed over with a skip test. */
  skipped: Record<string, number>
  words: Record<string, WordState>
  days: Record<string, DayState>
  /** By stop id, or "review" and "sprung.5" for the sessions outside the course. */
  drafts: Record<string, DraftEntry>
  settings: Settings
}

export const GOALS = [20, 40, 60] as const

export const emptyProgress = (): Progress => ({
  v: 1,
  done: {},
  skipped: {},
  words: {},
  days: {},
  drafts: {},
  settings: { goal: 20, sound: true, speak: true, at: 0 },
})

const DAY = 86_400_000
const INTERVAL_DAYS = [0, 1, 2, 4, 8, 16, 35, 90]

/** Local calendar day, so a late evening session counts for today. */
export function dayKey(time: number): string {
  const d = new Date(time)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

function shiftDay(key: string, by: number): string {
  const [y, m, d] = key.split("-").map(Number)
  return dayKey(new Date(y, m - 1, d + by, 12).getTime())
}

export function gradeWord(state: WordState | undefined, ok: boolean, now: number): WordState {
  if (!ok) return { b: 0, due: now + 10 * 60_000, at: now, miss: (state?.miss ?? 0) + 1 }
  // Repeating a word that isn't due yet is practice, not proof: the box stays.
  if (state && state.b > 0 && state.due > now) return { ...state, at: now }
  const b = Math.min((state?.b ?? 0) + 1, INTERVAL_DAYS.length - 1)
  // Reviews fall due in the early morning, not at the exact minute.
  const due = new Date(now + INTERVAL_DAYS[b] * DAY)
  due.setHours(4, 0, 0, 0)
  return { b, due: due.getTime(), at: now, miss: state?.miss ?? 0 }
}

export type SessionResult = {
  /** Step that was finished, if any. */
  stepId?: string
  accuracy: number
  xp: number
  /** First answer per word in this session. */
  words: Record<string, boolean>
  now: number
  device: string
}

export function applySession(progress: Progress, result: SessionResult): Progress {
  const words = { ...progress.words }
  for (const [id, ok] of Object.entries(result.words)) words[id] = gradeWord(words[id], ok, result.now)
  const key = dayKey(result.now)
  const day = progress.days[key] ?? {}
  const before = result.stepId ? progress.done[result.stepId] : undefined
  return {
    ...progress,
    words,
    days: { ...progress.days, [key]: { ...day, [result.device]: (day[result.device] ?? 0) + result.xp } },
    done: result.stepId
      ? {
          ...progress.done,
          [result.stepId]: { at: before?.at ?? result.now, acc: Math.max(before?.acc ?? 0, result.accuracy) },
        }
      : progress.done,
  }
}

/** Passing the skip test for lesson n opens it and everything before it. */
export function applySkip(progress: Progress, n: number, now: number): Progress {
  const skipped = { ...progress.skipped }
  for (const lesson of outline) if (lesson.n < n) skipped[lesson.n] ??= now
  return { ...progress, skipped }
}

/** Work from before a lesson had sections still counts: a section is done when all its parts were. */
export function isStepDone(p: Progress, id: string): boolean {
  const n = id.split(".")[0]
  if (p.done[id] || p.skipped[n]) return true
  return findStep(id)?.parts?.every((part) => p.done[`${n}.${part}`]) ?? false
}
export const isLessonDone = (p: Progress, n: number) => Boolean(p.skipped[n] || p.done[`${n}.x`])

/** The first lesson is open; every other one opens when the lesson before it is done. */
export function isLessonOpen(p: Progress, n: number): boolean {
  const index = outline.findIndex((lesson) => lesson.n === n)
  return index === 0 || (index > 0 && isLessonDone(p, outline[index - 1].n))
}

/** The stop the train waits at: the first one still to do. A passed exam leaves the whole lesson behind. */
export const currentStep = (p: Progress) => course.find((step) => !isLessonDone(p, step.lesson) && !isStepDone(p, step.id))

const DRAFT_DAYS = 30
const OPEN_DRAFTS = 3

export function openDraft(p: Progress, key: string, now: number, days = DRAFT_DAYS): Draft | undefined {
  const draft = p.drafts[key]
  return draft?.items && now - draft.at < days * DAY ? draft : undefined
}

export function saveDraft(p: Progress, key: string, draft: Draft): Progress {
  const drafts: Progress["drafts"] = { [key]: draft }
  let open = 1
  // Only the latest few keep their questions, so the saved state stays small.
  for (const [id, entry] of Object.entries(p.drafts).sort((a, b) => b[1].at - a[1].at)) {
    if (id === key || draft.at - entry.at > 2 * DRAFT_DAYS * DAY) continue
    drafts[id] = entry.items && ++open > OPEN_DRAFTS ? { at: entry.at } : entry
  }
  return { ...p, drafts }
}

export const closeDraft = (p: Progress, key: string, now: number): Progress =>
  p.drafts[key] ? { ...p, drafts: { ...p.drafts, [key]: { at: now } } } : p

export const draftShare = (draft: Draft) => draft.reached / draft.queue.length

/** Where "continue" leads: the unfinished stop worked on last, or else the first one still to do. */
export function nextStep(p: Progress, now: number): { step: Step; draft?: Draft } | undefined {
  let found: { step: Step; draft: Draft } | undefined
  for (const id of Object.keys(p.drafts)) {
    const step = findStep(id)
    const draft = openDraft(p, id, now)
    if (!step || !draft || isStepDone(p, id) || isLessonDone(p, step.lesson) || !isLessonOpen(p, step.lesson)) continue
    if (!found || draft.at > found.draft.at) found = { step, draft }
  }
  const step = currentStep(p)
  return found ?? (step && { step })
}

/** Inside an open lesson every stop is open, in any order. */
export function isStepOpen(p: Progress, id: string): boolean {
  if (isStepDone(p, id)) return true
  const step = course.find((s) => s.id === id)
  return step !== undefined && isLessonOpen(p, step.lesson)
}

export function lessonProgress(p: Progress, n: number): { done: number; total: number } {
  const lesson = outline.find((l) => l.n === n)
  const steps = lesson ? stepsOf(lesson) : []
  return { done: steps.filter((s) => isStepDone(p, s.id)).length, total: steps.length }
}

const xpOf = (day: DayState | undefined) => Object.values(day ?? {}).reduce((sum, xp) => sum + xp, 0)

export const xpOn = (p: Progress, time: number) => xpOf(p.days[dayKey(time)])
export const totalXp = (p: Progress) => Object.values(p.days).reduce((sum, day) => sum + xpOf(day), 0)

/** Days in a row with practice. Today still counts as open until midnight. */
export function streak(p: Progress, now: number): number {
  let key = dayKey(now)
  if (!p.days[key]) key = shiftDay(key, -1)
  let count = 0
  while (p.days[key]) {
    count++
    key = shiftDay(key, -1)
  }
  return count
}

export function week(p: Progress, now: number): { key: string; xp: number }[] {
  const today = dayKey(now)
  return Array.from({ length: 7 }, (_, i) => {
    const key = shiftDay(today, i - 6)
    return { key, xp: xpOf(p.days[key]) }
  })
}

export const dueWords = (p: Progress, now: number) =>
  Object.entries(p.words)
    .filter(([, w]) => w.due <= now)
    .sort((a, b) => a[1].due - b[1].due)
    .map(([id]) => id)

export const weakWords = (p: Progress) =>
  Object.entries(p.words)
    .filter(([, w]) => w.miss > 0 && w.b < 4)
    .sort((a, b) => b[1].miss - a[1].miss || a[1].b - b[1].b)
    .map(([id]) => id)

/** Joins two copies without losing work from either. Order doesn't matter. */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const out = emptyProgress()
  for (const source of [a, b]) {
    for (const [id, d] of Object.entries(source.done)) {
      const have = out.done[id]
      out.done[id] = have ? { at: Math.min(have.at, d.at), acc: Math.max(have.acc, d.acc) } : d
    }
    for (const [n, at] of Object.entries(source.skipped)) out.skipped[n] = Math.min(out.skipped[n] ?? at, at)
    for (const [id, w] of Object.entries(source.words)) {
      const have = out.words[id]
      if (!have || w.at > have.at || (w.at === have.at && w.b > have.b)) out.words[id] = w
    }
    for (const [key, day] of Object.entries(source.days)) {
      const sum = { ...out.days[key] }
      for (const [device, xp] of Object.entries(day)) sum[device] = Math.max(sum[device] ?? 0, xp)
      out.days[key] = sum
    }
    for (const [key, draft] of Object.entries(source.drafts)) {
      const have = out.drafts[key]
      if (!have || draft.at > have.at || (draft.at === have.at && !draft.items)) out.drafts[key] = draft
    }
  }
  out.settings = b.settings.at > a.settings.at ? b.settings : a.settings
  return out
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

function isDraftEntry(entry: unknown): boolean {
  if (!isRecord(entry) || !Number.isFinite(entry.at)) return false
  const { items, queue, reached, replies } = entry
  if (items === undefined) return true
  return (
    Array.isArray(items) &&
    items.every((item) => isRecord(item) && typeof item.t === "string") &&
    Array.isArray(queue) &&
    queue.every((i) => Number.isInteger(i) && i >= 0 && i < items.length) &&
    Number.isInteger(reached) &&
    Number(reached) >= 0 &&
    Number(reached) < queue.length &&
    isRecord(replies) &&
    Object.values(replies).every(isRecord)
  )
}

/** Accepts only what this version understands; anything else falls back to an empty part. */
export function parseProgress(value: unknown): Progress {
  const empty = emptyProgress()
  if (!isRecord(value) || value.v !== 1) return empty
  const part = <T>(key: string, valid: (entry: unknown) => boolean): Record<string, T> => {
    const source = value[key]
    if (!isRecord(source)) return {}
    return Object.fromEntries(Object.entries(source).filter(([, entry]) => valid(entry))) as Record<string, T>
  }
  const numbers =
    (...keys: string[]) =>
    (entry: unknown) =>
      isRecord(entry) && keys.every((key) => Number.isFinite(entry[key]))
  const settings = isRecord(value.settings) ? value.settings : {}
  return {
    v: 1,
    done: part("done", numbers("at", "acc")),
    skipped: part("skipped", (entry) => Number.isFinite(entry)),
    words: part("words", numbers("b", "due", "at", "miss")),
    days: part("days", (entry) => isRecord(entry) && Object.values(entry).every(Number.isFinite)),
    drafts: part("drafts", isDraftEntry),
    settings: {
      goal: GOALS.find((goal) => goal === settings.goal) ?? empty.settings.goal,
      sound: settings.sound !== false,
      speak: settings.speak !== false,
      at: Number.isFinite(settings.at) ? Number(settings.at) : 0,
    },
  }
}
