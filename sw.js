// Restrict the cache to this game, even on project pages sharing an origin.
const scope = self.registration.scope
const name = 'city-of-chaos:' + scope
const index = new URL('index.html', scope).href
const assets = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png'].map(p => new URL(p, scope).href)

self.addEventListener('install', event => {
  event.waitUntil(caches.open(name).then(cache => cache.addAll([index, ...assets])).then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const route = new URL(request.url)
  route.search = ''
  if (assets.includes(route.href)) {
    event.respondWith(caches.open(name).then(async cache => (await cache.match(route.href)) || fetch(request)))
    return
  }
  if (request.mode !== 'navigate' || ![scope, index].includes(route.href)) return
  event.respondWith((async () => {
    const cache = await caches.open(name)
    try {
      const response = await fetch(request)
      if (response.ok && !response.redirected && response.headers.get('content-type')?.includes('text/html')) {
        await cache.put(index, response.clone()).catch(() => {})
      }
      return response
    } catch {
      return (await cache.match(index)) || Response.error()
    }
  })())
})
