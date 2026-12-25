import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "jsr:@supabase/supabase-js@2"

/**
 * Accounts exist only to carry progress from one device to another, so there is no confirmation
 * mail: `signup` creates a ready-to-use user, `delete` removes the caller and their progress.
 * The function runs without the platform's JWT check because nobody has a token before signing up;
 * `delete` checks the token itself.
 */
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const HEADERS = {
  "content-type": "application/json",
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type",
  "access-control-allow-methods": "POST",
}
const reply = (status: number, body: object = {}) => new Response(JSON.stringify(body), { status, headers: HEADERS })

const HOUR = 3_600_000
const PER_ADDRESS = 5
const PER_HOUR = 60

/** The address is only kept as a keyed hash, and only for an hour. */
async function hashAddress(request: Request): Promise<string> {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown"
  const text = new TextEncoder()
  const key = await crypto.subtle.importKey(
    "raw",
    text.encode(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  )
  const digest = await crypto.subtle.sign("HMAC", key, text.encode(address))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")
}

async function tooMany(request: Request): Promise<boolean> {
  const ip_hash = await hashAddress(request)
  await admin.from("signup_attempts").delete().lt("created_at", new Date(Date.now() - HOUR).toISOString())
  const { error } = await admin.from("signup_attempts").insert({ ip_hash })
  if (error) throw error
  const count = { count: "exact", head: true } as const
  const [mine, all] = await Promise.all([
    admin.from("signup_attempts").select("*", count).eq("ip_hash", ip_hash),
    admin.from("signup_attempts").select("*", count),
  ])
  return (mine.count ?? 0) > PER_ADDRESS || (all.count ?? 0) > PER_HOUR
}

async function signUp(request: Request, email: unknown, password: unknown): Promise<Response> {
  if (typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return reply(400, { problem: "email" })
  }
  if (typeof password !== "string" || password.length < 8 || password.length > 72) return reply(400, { problem: "weak" })
  if (await tooMany(request)) return reply(429, { problem: "busy" })
  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  if (!error) return reply(200)
  if (error.code === "email_exists") return reply(409, { problem: "exists" })
  if (error.code === "weak_password") return reply(400, { problem: "weak" })
  if (error.code === "email_address_invalid" || error.code === "validation_failed") return reply(400, { problem: "email" })
  console.error("signup failed", error.code)
  return reply(500, { problem: "network" })
}

async function deleteUser(request: Request): Promise<Response> {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "")
  if (!token) return reply(401)
  const { data, error } = await admin.auth.getUser(token)
  if (error || !data.user) return reply(401)
  // learner_state goes with it (on delete cascade).
  const removed = await admin.auth.admin.deleteUser(data.user.id)
  return removed.error ? reply(500) : reply(200)
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: HEADERS })
  if (request.method !== "POST") return reply(405)
  try {
    const body = await request.json().catch(() => null)
    if (body?.action === "signup") return await signUp(request, body.email, body.password)
    if (body?.action === "delete") return await deleteUser(request)
    return reply(400)
  } catch (error) {
    console.error(error)
    return reply(500, { problem: "network" })
  }
})
