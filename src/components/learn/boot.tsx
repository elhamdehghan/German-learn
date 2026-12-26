"use client"

import { useEffect } from "react"

import { startAccount } from "@/lib/learn/account"
import { loadDictionary } from "@/lib/learn/course"

export function Boot() {
  useEffect(() => {
    startAccount()
    // Asks the browser not to clear the progress when the device runs low on space.
    void navigator.storage?.persist?.().catch(() => {})
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {})
      // Once the worker is in charge, fetch the dictionary, so review also works offline from the start.
      const warm = () => setTimeout(() => void loadDictionary().catch(() => {}), 3000)
      if (navigator.serviceWorker.controller) warm()
      else navigator.serviceWorker.addEventListener("controllerchange", warm, { once: true })
    }
  }, [])
  return null
}
