// Keeps the app usable in a tunnel: visited lessons, their code and their voices work offline.
const PAGES = "pages-v1"
const ASSETS = "assets-v1"
const AUDIO = "audio-v2"
const AUDIO_LIMIT = 1500
const ASSET_LIMIT = 400

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(PAGES).then((cache) => cache.addAll(["/", "/words", "/review", "/guide", "/profile"])))
  self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  const keep = [PAGES, ASSETS, AUDIO]
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => !keep.includes(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

async function trim(name, limit) {
  const cache = await caches.open(name)
  const keys = await cache.keys()
  await Promise.all(keys.slice(0, Math.max(0, keys.length - limit)).map((key) => cache.delete(key)))
}

/** Files whose name changes with their content: the first copy is good forever. */
async function cacheFirst(event, name, limit) {
  const cache = await caches.open(name)
  const url = event.request.url
  const hit = await cache.match(url)
  if (hit) return partial(event.request, hit)
  // Safari asks for audio in ranges; fetch the whole file once and cut the piece out here.
  const response = await fetch(url)
  if (response.status === 200) {
    event.waitUntil(cache.put(url, response.clone()).then(() => trim(name, limit)))
    return partial(event.request, response)
  }
  return response
}

async function partial(request, response) {
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range") ?? "")
  if (!range) return response
  const body = await response.arrayBuffer()
  const start = Number(range[1])
  const end = range[2] ? Math.min(Number(range[2]), body.byteLength - 1) : body.byteLength - 1
  if (start > end) return new Response(null, { status: 416, headers: { "content-range": `bytes */${body.byteLength}` } })
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: {
      "content-type": response.headers.get("content-type") ?? "audio/mpeg",
      "content-range": `bytes ${start}-${end}/${body.byteLength}`,
      "content-length": String(end - start + 1),
      "accept-ranges": "bytes",
    },
  })
}

/** Pages and their data: fresh when there is a network, the last copy when there isn't. */
async function networkFirst(event) {
  const cache = await caches.open(PAGES)
  try {
    const response = await fetch(event.request)
    if (response.ok && !response.redirected) event.waitUntil(cache.put(event.request, response.clone()))
    return response
  } catch (error) {
    const hit = await cache.match(event.request, { ignoreVary: event.request.mode === "navigate" })
    if (hit) return hit
    if (event.request.mode === "navigate") {
      const home = await cache.match("/", { ignoreVary: true })
      if (home) return home
    }
    throw error
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== "GET" || url.origin !== location.origin) return
  if (url.pathname.startsWith("/audio/")) event.respondWith(cacheFirst(event, AUDIO, AUDIO_LIMIT))
  else if (/^\/(_next\/static|fonts|icons)\//.test(url.pathname)) event.respondWith(cacheFirst(event, ASSETS, ASSET_LIMIT))
  else if (!url.pathname.startsWith("/_next/")) event.respondWith(networkFirst(event))
})
