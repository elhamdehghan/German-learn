"use client"

import { useSyncExternalStore } from "react"

import { emptyProgress, mergeProgress, parseProgress, type Progress, type Settings } from "./progress"

const KEY = "einstieg.progress"
const DEVICE_KEY = "einstieg.device"
const OWNER_KEY = "einstieg.owner"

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
      // Removed means signed out over there: nothing of it may come back from here.
      current = event.newValue === null ? emptyProgress() : mergeProgress(current ?? emptyProgress(), read())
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
  announceSaved()
}

/** Kept on this device at once, but not uploaded after every single answer. */
export function updateQuietly(change: (progress: Progress) => Progress) {
  write(change(getProgress()))
}

export function announceSaved() {
  savedListeners.forEach((notify) => notify())
}

/** Used by sync: takes over the server's copy without triggering another upload. */
export function absorbProgress(remote: Progress): Progress {
  write(mergeProgress(getProgress(), remote))
  return getProgress()
}

export function clearProgress() {
  current = emptyProgress()
  device = ""
  try {
    for (const key of [KEY, DEVICE_KEY, OWNER_KEY]) localStorage.removeItem(key)
  } catch {}
  listeners.forEach((notify) => notify())
}

/** Ties the progress on this device to one account. What belongs to someone else is never mixed in. */
export function claimProgress(user: string) {
  try {
    const owner = localStorage.getItem(OWNER_KEY)
    if (owner === user) return
    if (owner) clearProgress()
    localStorage.setItem(OWNER_KEY, user)
  } catch {}
}

export function releaseProgress() {
  try {
    localStorage.removeItem(OWNER_KEY)
  } catch {}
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
