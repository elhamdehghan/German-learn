"use client"

import { useSyncExternalStore } from "react"

let now = 0
const listeners = new Set<() => void>()

function tick() {
  now = Date.now()
  listeners.forEach((notify) => notify())
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) now = Date.now()
  listeners.add(listener)
  const timer = setInterval(tick, 20_000)
  const onShow = () => document.visibilityState === "visible" && tick()
  document.addEventListener("visibilitychange", onShow)
  return () => {
    listeners.delete(listener)
    clearInterval(timer)
    document.removeEventListener("visibilitychange", onShow)
  }
}

/** Current time, a few times a minute. 0 in the prerendered shell. */
export const useNow = () => useSyncExternalStore(subscribe, () => (now ||= Date.now()), () => 0)
