// Keeps the game on the device, so that a later visit starts at once, even with no connection.
// Pages are asked for afresh every time, so a new version is never missed. Files in assets/ carry
// their contents in their name, so one that is kept can never be out of date.
// To give it up one day: leave this file here, but let it only delete its caches and unregister itself.
const KEPT = 'pocketful-of-light';
const folder = new URL('./', self.location.href).href;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

/** What to do with a request: 'page', 'file' (never changes), 'sound' (hardly ever), or null to stay out of it. */
function kindOf(request) {
  const { href, pathname } = new URL(request.url);
  if (request.method !== 'GET' || !href.startsWith(folder) || request.headers.has('range')) return null;
  if (request.mode === 'navigate') return /\/(village|garden|home|catalogue|valley-catalogue|style)\.html/.test(pathname) ? null : 'page';
  if (/\/assets\/[^/]+\.(js|css|json|bin)$/.test(pathname)) return 'file';
  return /\/sound\/[^/]+\.mp3$/.test(pathname) ? 'sound' : null;
}

async function fresh(request, key) {
  const answer = await fetch(request);
  if (answer.ok) await (await caches.open(KEPT)).put(key, answer.clone());
  return answer;
}

/** The newest page, or without a connection the last one. A new version lets go of the files of the old. */
async function page(request) {
  const kept = await caches.open(KEPT);
  const before = await kept.match(folder);
  try {
    const answer = await fetch(request);
    if (!answer.ok) return answer;
    const text = await answer.clone().text();
    if (before && (await before.text()) !== text) {
      for (const old of await kept.keys()) {
        const name = old.url.split('/assets/')[1];
        if (name && !text.includes(name)) await kept.delete(old);
      }
    }
    await kept.put(folder, answer.clone());
    return answer;
  } catch (e) {
    const last = await kept.match(folder);
    if (last) return last;
    throw e;
  }
}

self.addEventListener('fetch', (e) => {
  const kind = kindOf(e.request);
  if (!kind) return;
  if (kind === 'page') {
    e.respondWith(page(e.request));
    return;
  }
  e.respondWith(caches.match(e.request.url).then((kept) => {
    if (!kept) return fresh(e.request, e.request.url);
    if (kind === 'sound') e.waitUntil(fresh(e.request, e.request.url).catch(() => null)); // asks whether it has changed
    return kept;
  }));
});

// The first visit has fetched its files before this worker was there to see. The page says which.
self.addEventListener('message', (e) => {
  e.waitUntil(caches.open(KEPT).then(async (kept) => {
    for (const url of [folder, ...e.data]) if (!(await kept.match(url))) await kept.add(url);
    e.source.postMessage('kept');
  }));
});
