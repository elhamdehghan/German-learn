"use client"

import { useCallback, useEffect, useState } from "react"

import { getProgress } from "@/lib/learn/store"
import type { Item } from "@/lib/learn/types"

export type SessionState = { run: number; items: Item[] | null; failed: boolean }

/** Builds the questions in the browser, new for every attempt. */
export function useSession(build: (seed: number) => Promise<Item[]>) {
  const [run, setRun] = useState(0)
  const [state, setState] = useState<SessionState>({ run: 0, items: null, failed: false })

  useEffect(() => {
    let alive = true
    build(Date.now()).then(
      (items) => {
        // With microphone exercises switched off there is always something else left to do.
        const wanted = getProgress().settings.speak ? items : items.filter((item) => item.t !== "speak")
        if (alive) setState({ run, items: wanted, failed: false })
      },
      () => alive && setState({ run, items: null, failed: true }),
    )
    return () => {
      alive = false
    }
  }, [build, run])

  const again = useCallback(() => setRun((n) => n + 1), [])
  return { ...(state.run === run ? state : { run, items: null, failed: false }), again }
}
