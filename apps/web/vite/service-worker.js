// Keeps the site working offline. static-files.ts fills in these two and writes this to /sw.js.
const VERSION = '__VERSION__';
const FILES = __FILES__;

const SITE = `oo27-site-${VERSION}`;
/** Kept between versions, because uploaded photos never change. */
const PHOTOS = 'oo27-photos';
const MOST_PHOTOS = 60;
/** After this long, a page the guest already has beats waiting for a new one. */
const PATIENCE = 4000;
const OFFLINE = '/offline';
const PAGES = ['/', '/invite', OFFLINE];

self.addEventListener('install', (event) => {
  const pages = PAGES.map((page) => new Request(page, { cache: 'no-cache' }));
  event.waitUntil(caches.open(SITE).then((site) => site.addAll([...pages, ...FILES])));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (!name.startsWith('oo27-') || name === SITE || name === PHOTOS) continue;
        await keepUsed(name).catch(() => {});
        await caches.delete(name);
      }
      await self.registration.navigationPreload?.enable();
      await self.clients.claim();
    })(),
  );
});

/** An update can start offline, so what the new pages still use moves over from the old version. */
async function keepUsed(name) {
  const [old, site] = await Promise.all([caches.open(name), caches.open(SITE)]);
  const pages = await Promise.all(PAGES.map(async (page) => (await site.match(page)).text()));
  for (const request of await old.keys()) {
    const { pathname } = new URL(request.url);
    const isUsed = pathname === '/api/live' || pages.some((html) => html.includes(pathname));
    if (!isUsed || PAGES.includes(pathname) || (await site.match(request))) continue;
    await site.put(request, await old.match(request));
  }
}

/** What the page loaded before this was running. */
self.addEventListener('message', (event) => {
  const load = (url) =>
    keepFirst(event, new Request(url, { headers: { Accept: 'image/webp,*/*' } })).catch(() => {});
  event.waitUntil(Promise.all(event.data.map(load)));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== location.origin || isAdmin(request)) return;
  // Part of a song or video.
  if (request.headers.has('Range')) return;
  if (request.mode === 'navigate') {
    if (!/^\/(api|media|cdn-cgi)\/|\.\w+$/.test(pathname)) event.respondWith(openPage(event));
  } else if (/^\/(assets|media)\//.test(pathname) || FILES.includes(pathname)) {
    event.respondWith(keepFirst(event, request));
  } else if (pathname === '/api/live') {
    event.respondWith(newestFirst(event));
  }
});

const isAdmin = ({ url, referrer }) =>
  [url, referrer].some((address) => address && /^\/admin(\/|$)/.test(new URL(address).pathname));

const find = (key) => caches.match(key, { ignoreVary: true });

/** The page gets its answer at once, and doesn't wait for the copy. */
function saveCopy(event, name, key, response) {
  event.waitUntil(save(name, key, response.clone()).catch(() => {}));
}

async function save(name, key, response) {
  // A photo only the admin may see says no-store.
  if (response.status !== 200 || /no-store/.test(response.headers.get('Cache-Control'))) return;
  const cache = await caches.open(name);
  await cache.put(key, response);
  if (name !== PHOTOS) return;
  const photos = await cache.keys();
  for (const old of photos.slice(0, -MOST_PHOTOS)) await cache.delete(old);
}

/** For files that never change under the same name. */
async function keepFirst(event, request) {
  const kept = await find(request);
  if (kept) return kept;
  const response = await fetch(request);
  const name = new URL(request.url).pathname.startsWith('/media/') ? PHOTOS : SITE;
  saveCopy(event, name, request, response);
  return response;
}

async function newestFirst(event) {
  const { request } = event;
  try {
    const response = await fetch(request);
    saveCopy(event, SITE, request, response);
    return response;
  } catch (error) {
    const kept = await find(request);
    if (kept) return kept;
    throw error;
  }
}

async function openPage(event) {
  const { pathname } = new URL(event.request.url);
  const kept = PAGES.includes(pathname) && (await find(pathname));
  const newest = (async () => {
    const response = (await event.preloadResponse) || (await fetch(event.request));
    if (kept && response.status >= 500) return kept;
    if (kept) saveCopy(event, SITE, pathname, response);
    return response;
  })();
  event.waitUntil(newest.catch(() => {}));
  if (!kept) return newest.catch(() => find(OFFLINE));
  const wait = new Promise((resolve) => setTimeout(resolve, PATIENCE, kept));
  return Promise.race([newest, wait]).catch(() => kept);
}
