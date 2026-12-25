"use client"

import { useSyncExternalStore } from "react"

import { getProgress } from "./store"

export const clipUrl = (id: string) => `/audio/${id}.mp3`

// One shared player: only one voice speaks at a time, and iOS only trusts an element that was
// started by a tap once.
let player: HTMLAudioElement | null = null
let playing: string | null = null
let finish: (() => void) | null = null
const listeners = new Set<() => void>()

const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA="

function element(): HTMLAudioElement {
  if (!player) {
    player = new Audio()
    player.preload = "auto"
    player.addEventListener("ended", () => settle())
    player.addEventListener("error", () => settle())
  }
  return player
}

function settle() {
  playing = null
  const done = finish
  finish = null
  done?.()
  listeners.forEach((notify) => notify())
}

/** Resolves when the clip has ended, was replaced, or couldn't be played. */
export function play(id: string | undefined, rate = 1): Promise<void> {
  if (!id) return Promise.resolve()
  const audio = element()
  settle()
  return new Promise((resolve) => {
    finish = resolve
    playing = id
    audio.src = clipUrl(id)
    audio.playbackRate = rate
    audio.preservesPitch = true
    listeners.forEach((notify) => notify())
    audio.play().catch(() => {
      if (playing === id) settle()
    })
  })
}

export function stop() {
  if (player && playing) player.pause()
  settle()
}

/** Lets later clips start on their own on iOS. Must run inside a tap. */
export function unlockAudio() {
  if (player) return
  const audio = element()
  audio.src = SILENCE
  audio.play().catch(() => {})
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const usePlaying = () => useSyncExternalStore(subscribe, () => playing, () => null)

const fetched = new Set<string>()

/** Warms the cache so the next screens speak without delay. */
export async function preload(ids: readonly string[]) {
  const queue = ids.filter((id) => !fetched.has(id))
  const worker = async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      fetched.add(id)
      try {
        await (await fetch(clipUrl(id), { priority: "low" })).arrayBuffer()
      } catch {
        fetched.delete(id)
        return
      }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()])
}

let context: AudioContext | null = null

type Note = [frequency: number, start: number, length: number]
const TUNES: Record<"good" | "bad" | "done", { wave: OscillatorType; volume: number; notes: Note[] }> = {
  good: { wave: "sine", volume: 0.16, notes: [[659, 0, 0.12], [988, 0.09, 0.2]] },
  bad: { wave: "triangle", volume: 0.14, notes: [[247, 0, 0.14], [196, 0.12, 0.24]] },
  // The three notes of a station chime.
  done: { wave: "sine", volume: 0.17, notes: [[523, 0, 0.22], [659, 0.17, 0.22], [784, 0.34, 0.5]] },
}

export function chime(name: keyof typeof TUNES) {
  if (name !== "done" && "vibrate" in navigator) navigator.vibrate(name === "good" ? 12 : [20, 50, 20])
  if (!getProgress().settings.sound) return
  try {
    context ??= new AudioContext()
    void context.resume()
    const { wave, volume, notes } = TUNES[name]
    for (const [frequency, start, length] of notes) {
      const at = context.currentTime + start
      const tone = context.createOscillator()
      const gain = context.createGain()
      tone.type = wave
      tone.frequency.value = frequency
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(volume, at + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.001, at + length)
      tone.connect(gain).connect(context.destination)
      tone.start(at)
      tone.stop(at + length)
    }
  } catch {
    // No Web Audio: stay silent.
  }
}
