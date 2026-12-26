"use client"

import type { SupabaseClient } from "@supabase/supabase-js"
import { useSyncExternalStore } from "react"

import { parseProgress } from "./progress"
import { absorbProgress, claimProgress, clearProgress, onProgressSaved, releaseProgress } from "./store"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

export type Account = {
  status: "unavailable" | "loading" | "out" | "in"
  email?: string
  sync: "idle" | "busy" | "saved" | "offline"
}

let account: Account = { status: url && key ? "loading" : "unavailable", sync: "idle" }
const SERVER: Account = account
const listeners = new Set<() => void>()
const set = (change: Partial<Account>) => {
  account = { ...account, ...change }
  listeners.forEach((notify) => notify())
}

let client: Promise<SupabaseClient> | null = null
const STORAGE_KEY = "einstieg.auth"

function connect(): Promise<SupabaseClient> {
  client ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(url!, key!, { auth: { storageKey: STORAGE_KEY, detectSessionInUrl: false } }),
  )
  return client
}

let running: Promise<void> | null = null
let again = false

/** Pull, merge, push. Merging is order-independent, so a repeated or late run does no harm. */
export function syncNow(): Promise<void> {
  if (account.status !== "in") return Promise.resolve()
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    set({ sync: "busy" })
    try {
      const supabase = await connect()
      const { data: auth, error: authError } = await supabase.auth.getSession()
      // An expired login can't be renewed offline; that is not the same as being signed out.
      if (authError && !auth.session) throw authError
      const user = auth.session?.user
      if (!user) return set({ status: "out", email: undefined, sync: "idle" })
      set({ email: user.email })
      claimProgress(user.id)
      const { data, error } = await supabase.from("learner_state").select("state").eq("user_id", user.id).maybeSingle()
      if (error) throw error
      const merged = absorbProgress(parseProgress(data?.state))
      const { error: saveError } = await supabase
        .from("learner_state")
        .upsert({ user_id: user.id, state: merged, updated_at: new Date().toISOString() })
      if (saveError) throw saveError
      set({ sync: "saved" })
    } catch {
      set({ sync: "offline" })
    } finally {
      running = null
      if (again) {
        again = false
        void syncNow()
      }
    }
  })()
  return running
}

let started = false

/** Called once from the root. The Supabase client is only downloaded when someone has signed in here before. */
export function startAccount() {
  if (started || account.status === "unavailable") return
  started = true
  let timer: ReturnType<typeof setTimeout>
  onProgressSaved(() => {
    clearTimeout(timer)
    timer = setTimeout(() => void syncNow(), 1500)
  })
  document.addEventListener("visibilitychange", () => void syncNow())
  window.addEventListener("online", () => void syncNow())
  let known = false
  try {
    known = Boolean(localStorage.getItem(STORAGE_KEY))
  } catch {}
  if (!known) return set({ status: "out" })
  void connect().then(async (supabase) => {
    const { data, error } = await supabase.auth.getSession()
    if (!data.session && !error) return set({ status: "out" })
    set({ status: "in", email: data.session?.user.email })
    void syncNow()
  })
}

export type AuthProblem = "exists" | "wrong" | "weak" | "email" | "busy" | "network"

async function callAccount(body: object, token?: string): Promise<{ ok: boolean; problem?: AuthProblem }> {
  try {
    const response = await fetch(`${url}/functions/v1/account`, {
      method: "POST",
      headers: { "content-type": "application/json", apikey: key!, ...(token && { authorization: `Bearer ${token}` }) },
      body: JSON.stringify(body),
    })
    if (response.ok) return { ok: true }
    const { problem } = (await response.json().catch(() => ({}))) as { problem?: AuthProblem }
    return { ok: false, problem: problem ?? "network" }
  } catch {
    return { ok: false, problem: "network" }
  }
}

export async function signIn(email: string, password: string): Promise<AuthProblem | null> {
  const supabase = await connect()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    if (error.status === 429) return "busy"
    return error.status === 400 ? "wrong" : "network"
  }
  set({ status: "in", email: data.user.email })
  await syncNow()
  return null
}

export async function signUp(email: string, password: string): Promise<AuthProblem | null> {
  const { ok, problem } = await callAccount({ action: "signup", email, password })
  return ok ? signIn(email, password) : (problem ?? "network")
}

/** The next person on this device starts clean, so nothing is removed before the server has it all. */
export async function signOut(): Promise<boolean> {
  await syncNow()
  if (account.sync === "offline") return false
  const supabase = await connect()
  await supabase.auth.signOut({ scope: "local" })
  clearProgress()
  set({ status: "out", email: undefined, sync: "idle" })
  return true
}

export async function deleteAccount(): Promise<boolean> {
  const supabase = await connect()
  const { data } = await supabase.auth.getSession()
  if (!data.session) return false
  const { ok } = await callAccount({ action: "delete" }, data.session.access_token)
  if (!ok) return false
  await supabase.auth.signOut({ scope: "local" })
  releaseProgress()
  set({ status: "out", email: undefined, sync: "idle" })
  return true
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useAccount = () => useSyncExternalStore(subscribe, () => account, () => SERVER)
