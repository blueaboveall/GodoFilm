const CACHE_NAME = 'godofilm-v12';
const APP_SHELL = [
  './',
  './index.html',
  './style.css?v=8',
  './script.js',
  './manifest.json',
  './assets/branding/icon.png',
  './assets/branding/god-text.png',
  './assets/branding/camera-o.png',
  './assets/guides/guide-1.png',
  './assets/guides/guide-2.png',
  './assets/guides/guide-3.png',
  './assets/backgrounds/home-background.png',
  './assets/backgrounds/bg-sorae-peak.png',
  './assets/backgrounds/bg-baebong-craft-english.png',
  './assets/backgrounds/bg-surak-peak.png',
  './assets/backgrounds/bg-gooreum-craft-korean.png',
  './assets/backgrounds/bg-mireuk-peak.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(APP_SHELL.map((path) => new Request(new URL(path, self.registration.scope), { cache: 'reload' })))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => /^godofilm-v\d+$/.test(k) && k !== CACHE_NAME)
        .map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (url.hostname.includes('open-meteo.com')) return;

  if (event.request.method !== 'GET' || !url.href.startsWith(self.registration.scope) ||
      event.request.headers.has('Range')) return;

  const request = event.request;
  const cache = caches.open(CACHE_NAME);
  const cached = cache.then(store => store.match(request)).catch(() => undefined);
  const isImage = request.destination === 'image';
  const network = fetch(request, { cache: isImage ? 'default' : 'no-cache' });

  // Refresh even when a slow connection makes us fall back to the saved copy.
  event.waitUntil(network.then(response => {
    if (response.status !== 200 || response.redirected) return;
    const copy = response.clone();
    return cache.then(store => store.put(request, copy));
  }).catch(() => {}));

  if (isImage) {
    event.respondWith(cached.then(hit => hit || network));
    return;
  }

  // Revalidate app code on each visit without interrupting an active recording.
  const fresh = network.then(async response => {
    if (response.status >= 500) return (await cached) || response;
    return response;
  }).catch(async error => {
    const hit = await cached;
    if (hit) return hit;
    throw error;
  });
  const fallback = new Promise(resolve => setTimeout(resolve, 3000))
    .then(async () => (await cached) || fresh);
  event.respondWith(Promise.race([fresh, fallback]));
});
