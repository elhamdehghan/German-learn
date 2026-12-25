"use client"

import { useSyncExternalStore } from "react"

import { emptyProgress, mergeProgress, parseProgress, type Progress, type Settings } from "./progress"

const KEY = "einstieg.progress"
const DEVICE_KEY = "einstieg.device"

let current: Progress | null = null
let device = ""
const listeners = new Set<() => void>()
const savedListeners = new Set<() => void>()

function read(): Progress {
  try {
    return parseProgress(JSON.parse(localStorage.getItem(KEY) ?? "null"))
  } catch {
    return emptyProgress()
  }
}

export function getProgress(): Progress {
  if (!current) {
    current = read()
    // Another tab saved: join its work with ours instead of overwriting it.
    window.addEventListener("storage", (event) => {
      if (event.key !== KEY) return
      current = mergeProgress(current ?? emptyProgress(), read())
      listeners.forEach((notify) => notify())
    })
  }
  return current
}

function write(next: Progress) {
  current = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Private mode or a full disk: the session still works, it just isn't kept.
  }
  listeners.forEach((notify) => notify())
}

export function updateProgress(change: (progress: Progress) => Progress) {
  write(change(getProgress()))
  savedListeners.forEach((notify) => notify())
}

/** Used by sync: takes over the server's copy without triggering another upload. */
export function absorbProgress(remote: Progress): Progress {
  write(mergeProgress(getProgress(), remote))
  return getProgress()
}

export function clearProgress() {
  write(emptyProgress())
}

export function onProgressSaved(listener: () => void) {
  savedListeners.add(listener)
  return () => {
    savedListeners.delete(listener)
  }
}

export function updateSettings(change: Partial<Omit<Settings, "at">>) {
  updateProgress((p) => ({ ...p, settings: { ...p.settings, ...change, at: Date.now() } }))
}

export function deviceId(): string {
  if (device) return device
  try {
    device = localStorage.getItem(DEVICE_KEY) ?? ""
    if (!device) {
      device = Math.random().toString(36).slice(2, 10)
      localStorage.setItem(DEVICE_KEY, device)
    }
  } catch {
    device ||= Math.random().toString(36).slice(2, 10)
  }
  return device
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** null while the page is still the prerendered shell. */
export const useProgress = (): Progress | null => useSyncExternalStore(subscribe, getProgress, () => null)
