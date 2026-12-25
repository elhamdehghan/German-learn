"use client"

import { useEffect } from "react"

import { startAccount } from "@/lib/learn/account"

export function Boot() {
  useEffect(() => {
    startAccount()
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {})
    }
  }, [])
  return null
}
