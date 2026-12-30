// Keeps the web copy working without a connection. The browser runs this beside
// the page. The build fills in FILES, so any change to the page changes this file
// too, which is how browsers notice a new version. It is ready for the next visit.
const FILES = '%FILES%'; // each file's name and SHA-256; '' is the page itself
const KEPT = 'teserae-%VERSION%';

const address = (name) => new URL(name, self.registration.scope).href;
const sha256 = async (bytes) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Keep every file or none. A server may still be sending an old one: if so, give up until the next visit. */
async function keep() {
  const files = await Promise.all(Object.entries(FILES).map(async ([name, hash]) => {
    const answer = await fetch(address(name), { cache: 'no-cache' });
    if (!answer.ok || await sha256(await answer.clone().arrayBuffer()) !== hash) throw new Error(`not the expected file: ${name || 'the page'}`);
    return [address(name), answer];
  }));
  const kept = await caches.open(KEPT);
  await Promise.all(files.map(([url, answer]) => kept.put(url, answer)));
  await self.skipWaiting();
}
/** Other pages at the same address have their own, so only remove ours. */
async function tidy() {
  for (const name of await caches.keys()) if (name.startsWith('teserae-') && name !== KEPT) await caches.delete(name);
  await self.clients.claim();
}
async function find(request, url) {
  return await (await caches.open(KEPT)).match(url) ?? fetch(request);
}

self.addEventListener('install', (e) => e.waitUntil(keep()));
self.addEventListener('activate', (e) => e.waitUntil(tidy()));
self.addEventListener('fetch', (e) => {
  const url = e.request.url.replace(/[?#].*$/, '').replace(/\/index\.html$/, '/');
  if (e.request.method === 'GET' && Object.keys(FILES).some((name) => address(name) === url)) e.respondWith(find(e.request, url));
});
