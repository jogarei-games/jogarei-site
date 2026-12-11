// Jogarei service worker (JO226), written by the build: site/src/lib/pwa.js.
const CACHE = "jogarei-mxjl2kzh";
const SCOPE = new URL(self.registration.scope).pathname;
const OFFLINE = SCOPE + 'offline/';
// JO491: an English page's offline answer is in English
const offlineFor = (path) => (path.startsWith(SCOPE + 'en/') ? SCOPE + 'en/offline/' : OFFLINE);
const PRECACHE = ["offline/","en/offline/","salvos/","_astro/Base.C1WwWNIL.css","_astro/Base.astro_astro_type_script_index_0_lang.dhpz_Gl8.js","_astro/Header.astro_astro_type_script_index_0_lang.BAc1wi5F.js","_astro/JourneyBar.astro_astro_type_script_index_0_lang.CAOpjFRS.js","_astro/RadioPlayer.astro_astro_type_script_index_0_lang.BG3hIrZh.js","apple-touch-icon.png","favicon.svg","manifest.webmanifest","_astro/AlertBox.astro_astro_type_script_index_0_lang.Z6oejqbu.js","_astro/Newsletter.astro_astro_type_script_index_0_lang.Z6oejqbu.js","_astro/SavedPage.astro_astro_type_script_index_0_lang.DCiNa7sC.js"];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE.map((p) => SCOPE + p))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("jogarei-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const keep = (request, response) => {
  // a redirected response cannot answer a navigation, so it is never kept
  if (response.ok && response.type === 'basic' && !response.redirected) {
    const copy = response.clone();
    caches.open(CACHE).then((cache) => cache.put(request, copy));
  }
  return response;
};

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  if (request.destination === 'video' || request.destination === 'audio') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  if (url.pathname === SCOPE + 'sw.js') return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then((response) => keep(request, response)).catch(() =>
      caches.match(request, { ignoreSearch: true }).then((hit) => hit || caches.match(offlineFor(url.pathname)))));
    return;
  }
  if (url.pathname.startsWith(SCOPE + '_astro/')) {
    event.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((response) => keep(request, response))));
    return;
  }
  event.respondWith(fetch(request).then((response) => keep(request, response)).catch(() =>
    caches.match(request).then((hit) => hit || Response.error())));
});

// JO273: an "Avise-me" alert pushed to the installed site (alerts.js alertPush): the game's
// sale or launch as a notification, and a tap opens its page. Only a path inside this scope
// is ever opened, so a message can never send the player to another site.
const inScope = (path) => typeof path === 'string' && /^[a-z0-9][a-z0-9/._-]*$/i.test(path) && !path.includes('..');

self.addEventListener('push', (event) => {
  let msg = {};
  try { msg = event.data ? event.data.json() : {}; } catch { return; }
  if (!msg.title) return;
  event.waitUntil(self.registration.showNotification(String(msg.title), {
    body: String(msg.body ?? ''),
    tag: msg.tag ? String(msg.tag) : undefined,
    icon: SCOPE + 'icon-192.png',
    badge: SCOPE + 'icon-192.png',
    data: { url: SCOPE + (inScope(msg.path) ? msg.path : '') },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || SCOPE;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((open) => {
    const same = open.find((c) => new URL(c.url).pathname === new URL(url, self.location.origin).pathname);
    return same ? same.focus() : self.clients.openWindow(url);
  }));
});
