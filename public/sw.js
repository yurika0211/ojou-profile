/* Service worker: keeps a copy of the page in the browser so repeat visits load fast
   (and still open when the network is flaky or offline).

   - the page itself (navigations): network first, cached copy if the network fails or stalls
   - /assets/* (Vite output, file names carry a content hash): cache first
   - /img/* and other same-origin files: serve the cached copy, refresh it in the background
   - Google Fonts: the CSS is refreshed in the background, the font files are cache first
   - music / video: left to the browser (they stream in pieces; its own HTTP cache handles them)

   Works at the domain root and under a sub-path (GitHub Pages: user.github.io/<repo>/).
   All of a user's GitHub Pages sites share one origin, and so one set of caches: every name
   here starts with this site's path, and only those are ever cleaned up.

   Bump VERSION to throw away every cached file on the next visit. */

const VERSION = 'v2'
const SCOPE = new URL(self.registration.scope).pathname // '/' or '/<repo>/'
const NS = `ojou:${SCOPE}:`
const PAGES = `${NS}pages-${VERSION}`
const ASSETS = `${NS}assets-${VERSION}`
const FILES = `${NS}files-${VERSION}`
const FONT_CSS = `${NS}font-css-${VERSION}`
const FONTS = `${NS}fonts-${VERSION}`
const KEEP = new Set([PAGES, ASSETS, FILES, FONT_CSS, FONTS])
// the Chinese fonts arrive as ~100 small slices each, so the font cache needs room
const LIMIT = { [PAGES]: 8, [ASSETS]: 80, [FILES]: 60, [FONT_CSS]: 4, [FONTS]: 240 }
const NAV_TIMEOUT = 3500

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      await Promise.all(names.filter((n) => n.startsWith(NS) && !KEEP.has(n)).map((n) => caches.delete(n)))
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || req.headers.has('range')) return
  if (req.destination === 'audio' || req.destination === 'video') return
  const url = new URL(req.url)

  if (url.origin === self.location.origin) {
    if (!url.pathname.startsWith(SCOPE)) return // another site on the same origin
    const path = url.pathname.slice(SCOPE.length)
    if (req.mode === 'navigate') return event.respondWith(networkFirst(event, req, PAGES))
    if (path.startsWith('assets/')) return event.respondWith(cacheFirst(event, req, ASSETS))
    if (path === 'sw.js') return
    return event.respondWith(staleWhileRevalidate(event, req, FILES))
  }
  if (url.hostname === 'fonts.googleapis.com') return event.respondWith(staleWhileRevalidate(event, req, FONT_CSS))
  if (url.hostname === 'fonts.gstatic.com') return event.respondWith(cacheFirst(event, req, FONTS))
  // everything else (outbound links, other sites) goes straight to the network
})

/** Only keep complete, successful, readable responses. Some hosts answer a missing file
    with the page itself (SPA fallback); never store that HTML under an image's URL. */
const cacheable = (req, res) =>
  res && res.ok && res.status === 200 && res.type !== 'opaque' &&
  (req.mode === 'navigate' || !(res.headers.get('content-type') || '').includes('text/html'))

async function put(event, name, req, res) {
  if (!cacheable(req, res)) return
  const cache = await caches.open(name)
  await cache.put(req, res)
  event.waitUntil(trim(name))
}

/** Drop the oldest entries once a cache grows past its limit. */
async function trim(name) {
  const cache = await caches.open(name)
  const keys = await cache.keys()
  const extra = keys.length - (LIMIT[name] ?? 50)
  for (let k = 0; k < extra; k++) await cache.delete(keys[k])
}

async function networkFirst(event, req, name) {
  const cached = caches.open(name).then((c) => c.match(req, { ignoreSearch: true }))
  const network = fetch(req).then((res) => {
    event.waitUntil(put(event, name, req, res.clone()))
    return res
  })
  // a stalled connection falls back to the cached page after NAV_TIMEOUT
  const timeout = new Promise((resolve) => setTimeout(resolve, NAV_TIMEOUT)).then(() => cached)
  event.waitUntil(network.catch(() => {})) // let a late response still refresh the cache
  try {
    const first = await Promise.race([network, timeout])
    if (first) return first
    return await network
  } catch {
    const hit = await cached
    if (hit) return hit
    throw new Error('offline and not cached')
  }
}

async function cacheFirst(event, req, name) {
  const hit = await (await caches.open(name)).match(req)
  if (hit) return hit
  const res = await fetch(req)
  event.waitUntil(put(event, name, req, res.clone()))
  return res
}

async function staleWhileRevalidate(event, req, name) {
  const hit = await (await caches.open(name)).match(req)
  const network = fetch(req).then((res) => {
    event.waitUntil(put(event, name, req, res.clone()))
    return res
  })
  if (hit) {
    event.waitUntil(network.catch(() => {}))
    return hit
  }
  return network
}
