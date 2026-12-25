// Written by scripts/offline.mjs. Keeps a copy of the game, to play without a connection.
const PREFIX = 'clicktoconnect ';
const COPY = PREFIX + "75dd88636805";
const FILES = ["./","assets/index-mwY4Qn8j.js","assets/CanvasRenderer-DlDl-vr2.js","assets/Filter-BKR9QKW8.js","assets/RenderTargetSystem-BE8VyLXG.js","assets/WebGLRenderer-oCUaPNsF.js","assets/WebGPURenderer-D6IwhQmF.js","assets/browserAll-8NykkJfU.js","assets/getTexelRangeRects-DZtCKXND.js","assets/init-VsaUXrd-.js","assets/webworkerAll-B9t88B28.js","assets/index-DX525F9k.css","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","manifest.webmanifest"];
/** After this long without an answer the copy is used. */
const PATIENCE = 4000;

self.addEventListener('install', (e) => {
  // Past the browser's own store, which may be ten minutes old.
  const fresh = FILES.map((file) => new Request(file, { cache: 'reload' }));
  e.waitUntil(caches.open(COPY).then((copy) => copy.addAll(fresh)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  // The copy before this one stays: a page of that build may still be open, and loading.
  const old = async () => {
    const copies = (await caches.keys()).filter((name) => name.startsWith(PREFIX) && name !== COPY);
    await Promise.all(copies.slice(0, -1).map((name) => caches.delete(name)));
    await self.clients.claim();
  };
  e.waitUntil(old());
});

const kept = async (file) => (await (await caches.open(COPY)).match(file)) ?? Response.error();

/** The page itself: the newest there is, or the copy if that takes too long. */
async function page(address) {
  const late = new Promise((done) => setTimeout(done, PATIENCE));
  const newest = fetch(address, { cache: 'no-cache' }).then((answer) => (answer.ok ? answer : undefined), () => undefined);
  return (await Promise.race([newest, late])) ?? kept('./');
}

self.addEventListener('fetch', (e) => {
  const { method, mode, url } = e.request;
  const { origin, pathname } = new URL(url);
  // Which build is out is asked of the server, always.
  if (method !== 'GET' || origin !== self.location.origin || pathname.endsWith('/version.json')) return;
  if (mode === 'navigate') {
    // Only the game: anything else at this address is not ours to answer for.
    const scope = new URL(self.registration.scope).pathname;
    if (pathname === scope || pathname === scope + 'index.html') e.respondWith(page(url));
    return;
  }
  // Everything else has its build in its name, or hardly ever changes.
  e.respondWith(caches.match(e.request).then((copy) => copy ?? fetch(e.request)));
});
