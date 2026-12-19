self.cityBuild={"id":"9bb8cacfd3eb6d76","files":["assets/barlow-condensed-latin-700-normal-v1xN8_Wq.woff2","assets/barlow-condensed-latin-800-normal-BKzMuPgK.woff2","assets/barlow-latin-600-normal-DILqtrty.woff2","assets/barlow-latin-700-normal-A9pxMQ4z.woff2","assets/index-BC6A6_RO.css","assets/index-Bnkt4IoF.js","assets/noto-sans-devanagari-devanagari-700-normal-3-5MhxeQ.woff2","assets/noto-sans-telugu-telugu-600-normal-ShqxMSqt.woff2","assets/physics-CVhEAedy.bin","assets/physics-DPWNhaAI.js","assets/three-_3kRRHyp.js"]};
// Keep all URLs and cache cleanup scoped to this project on a shared Pages origin.
const root = self.registration.scope
const prefix = 'city-of-chaos:' + root
const build = self.cityBuild
const name = build ? prefix + ':' + build.id : prefix
const index = new URL('index.html',root).href
const assets = new Set(['manifest.webmanifest','icon-192.png','icon-512.png',...(build?.files || [])]
  .map(path => new URL(path,root).href))

self.addEventListener('install',event => {
  event.waitUntil((async () => {
    const cache = await caches.open(name)
    // Hashed assets can be reused from the first visit's HTTP cache.
    await cache.addAll([...assets].map(url => new Request(url,{cache:'force-cache'})))
    const shell = await fetch(build ? index+'?release='+build.id : index,{cache:'no-cache'})
    if (!shell.ok || shell.redirected || !shell.headers.get('content-type')?.includes('text/html')) {
      throw Error('Game shell unavailable')
    }
    await cache.put(index,shell)
    await self.skipWaiting()
  })())
})
self.addEventListener('activate',event => {
  event.waitUntil((async () => {
    await self.clients.claim()
    for (const key of await caches.keys()) {
      if (key !== name && (key === prefix || key.startsWith(prefix+':'))) await caches.delete(key)
    }
  })())
})
self.addEventListener('fetch',event => {
  const {request}=event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  url.search=''
  const page = request.mode === 'navigate' && (url.href === root || url.href === index)
  if (!page && !assets.has(url.href)) return
  event.respondWith((async () => {
    const cache = await caches.open(name)
    const cached = await cache.match(page ? index : url.href)
    // Hosted releases have a versioned worker. Serve the matched release
    // immediately, even on an intermittent or stalled mobile network.
    if (cached && (build || !page)) return cached
    try {
      const fresh = await fetch(request)
      if (page && fresh.ok && !fresh.redirected) await cache.put(index,fresh.clone()).catch(()=>{})
      return fresh
    } catch {
      return cached || Response.error()
    }
  })())
})
