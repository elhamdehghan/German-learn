"use client"

import { useCallback, useEffect, useState } from "react"

import { closeDraft, type Draft, openDraft, saveDraft } from "@/lib/learn/progress"
import { announceSaved, getProgress, updateQuietly } from "@/lib/learn/store"
import type { Item } from "@/lib/learn/types"

export type SessionState = { run: number; items: Item[] | null; saved?: Draft; failed: boolean }

/** Goes on with the session left under `draftKey`, or builds new questions. `days` is how long it can be picked up. */
export function useSession(draftKey: string, build: (seed: number) => Promise<Item[]>, days?: number) {
  const [run, setRun] = useState(0)
  const [state, setState] = useState<SessionState>({ run: 0, items: null, failed: false })

  useEffect(() => {
    let alive = true
    const saved = openDraft(getProgress(), draftKey, Date.now(), days)
    const load = async () => {
      if (saved) return saved.items
      const items = await build(Date.now())
      // With microphone exercises switched off there is always something else left to do.
      return getProgress().settings.speak ? items : items.filter((item) => item.t !== "speak")
    }
    load().then(
      (items) => alive && setState({ run, items, saved, failed: false }),
      () => alive && setState({ run, items: null, failed: true }),
    )
    return () => {
      alive = false
    }
  }, [draftKey, build, days, run])

  // Leaving the session is the moment to upload where it stopped.
  useEffect(() => announceSaved, [])

  const again = useCallback(() => setRun((n) => n + 1), [])
  const restart = useCallback(() => {
    updateQuietly((p) => closeDraft(p, draftKey, Date.now()))
    again()
  }, [draftKey, again])
  const { items } = state
  const save = useCallback(
    (at: Pick<Draft, "queue" | "reached" | "replies">) => {
      if (items) updateQuietly((p) => saveDraft(p, draftKey, { ...at, items, at: Date.now() }))
    },
    [draftKey, items],
  )
  return { ...(state.run === run ? state : { run, items: null, saved: undefined, failed: false }), again, restart, save }
}
