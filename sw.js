/* Service worker for the installable build.

   THE PAGE AND THE LIST OF FILES ALWAYS COME FROM THE NETWORK. Nobody may keep an old build: this link is out with
   a studio, and a stale copy is a much worse failure than a slower second load.

   Every other file is known by its CONTENT. files.json (made by tools/make-file-list.mjs when a build is shipped)
   says which content each address has in this build, and which page belongs to it. A file whose content is already
   here is answered from the cache without asking the server; anything else is fetched, and its content is checked
   before it is used and kept. So after an update only the files that really changed travel again, and two builds
   cannot mix: a page only gets files of its own list.

   If the page and the list do not belong together (somebody shipped without making the list, or an update is just
   arriving), this worker does what it always did: network first, and the kept copies only when the network is away.
   The rules are tested in tools/test-kept-files.mjs. */

const FILES = 'meadowlark-files-by-content-1';   // '/@content/HASH'  -> the file
const BUILDS = 'meadowlark-builds-1';            // '/@list/ID', '/@newest', '/@page/PATH' and '/@client/ID' (these name a list)
const OLD = 'meadowlark-moonlit-riding-20261010'; // what the worker before this one kept, by address
const LIST = 'files.json';

const base = new URL('./', self.location.href);
const key = hash => new Request(new URL('@content/' + hash, base));
const note = name => new Request(new URL('@' + name, base));
const hex = buffer => Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
const hashOf = async bytes => hex(await crypto.subtle.digest('SHA-256', bytes));
const pathOf = url => { try { return decodeURIComponent(new URL(url, base).pathname.slice(base.pathname.length)); } catch { return ''; } };
const copy = (bytes, from) => new Response(bytes, { headers: { 'Content-Type': from.headers.get('Content-Type') || 'application/octet-stream' } });

const clientsBuild = new Map();   // client id -> promise of the list it may use, or null
const coming = new Map();         // content -> promise of its bytes, so that a file asked for twice travels once

self.addEventListener('install', () => self.skipWaiting());   // a new build takes over immediately
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const goodList = list => list && typeof list.files === 'object' && typeof list.pages === 'object' ? list : null;
const readList = async (c, id) => { const r = id && await c.match(note('list/' + id)); return r ? goodList(await r.json()) : null; };
/* The list may be missing or late, but it may never hold up the game: when it has not come 4 seconds after the page
   itself has arrived, this visit goes without it, and the network decides as before. */
function askList(patience, from = Promise.resolve()) {
  const stop = new AbortController(), wait = ms => new Promise(ok => setTimeout(ok, ms));
  const list = fetch(new URL(LIST, base), { cache: 'no-cache', signal: stop.signal }).then(r => r.ok ? r.json() : null).then(goodList).catch(() => null);
  return Promise.race([list, from.catch(() => {}).then(() => wait(patience)).then(() => { stop.abort(); return null; })]);
}
/* The page and the list of one build are remembered together, and which of the open pages belongs to it. */
async function remember(name, page, bytes, list, clientId) {
  const c = await caches.open(BUILDS), text = JSON.stringify(list), id = await hashOf(new TextEncoder().encode(text));
  await c.put(note('list/' + id), new Response(text));
  await Promise.all([c.put(note('page/' + name), new Response(bytes, { headers: { 'Content-Type': page.headers.get('Content-Type') || 'text/html; charset=utf-8', 'X-List': id } })),
    c.put(note('newest'), new Response(id)), clientId && c.put(note('client/' + clientId), new Response(id))]);
  return list;
}

/* One visit: the page from the network, and beside it the list. The page is shown at once; its files wait for the
   answer to "do these two belong together?". */
function visit(request, clientId) {
  const url = new URL(request.url);
  const name = pathOf(url.href) || 'index.html';
  const page = fetch(new Request(request, { cache: 'no-cache' })), whole = page.then(r => r.clone().arrayBuffer()), list = askList(4000, whole);
  const settled = (async () => {
    const [answer, bytes, files] = await Promise.all([page, whole, list]);
    if (!files || !answer.ok || !files.pages[name]) return null;
    return files.pages[name] === await hashOf(bytes) ? remember(name, answer, bytes, files, clientId) : null;
  })().catch(() => null);
  if (clientId) clientsBuild.set(clientId, settled);
  return { settled, answer: page.then(r => r.clone(), async error => {
    // No network: the last whole build that was here.
    const c = await caches.open(BUILDS), kept = await c.match(note('page/' + name));
    if (!kept) { const old = await caches.match(request, { ignoreSearch: true }); if (old) return old; throw error; }
    if (clientId) { const id = kept.headers.get('X-List'); clientsBuild.set(clientId, readList(c, id)); await c.put(note('client/' + clientId), new Response(id)).catch(() => {}); }
    return kept;
  }) };
}
/* The browser may stop this worker between two files; the list of a page that is still open is then read again. */
function buildOf(clientId) {
  if (!clientId) return Promise.resolve(null);
  if (!clientsBuild.has(clientId)) clientsBuild.set(clientId, (async () => {
    const c = await caches.open(BUILDS), r = await c.match(note('client/' + clientId));
    return r ? readList(c, await r.text()) : null;
  })().catch(() => null));
  return clientsBuild.get(clientId);
}

/* What this computer may still have under the plain address: from the worker before this one, or in the browser's own
   cache. It is used only if its content is the right one. (The browser asks the server itself if it has nothing.) */
async function plainCopy(url, hash) {
  for (const from of [() => caches.match(url, { cacheName: OLD }), () => fetch(url, { cache: 'force-cache', credentials: 'same-origin' })]) {
    const answer = await from().catch(() => null);
    if (!answer || !answer.ok) continue;
    const bytes = await answer.arrayBuffer();
    if (await hashOf(bytes) === hash) return { answer, bytes, right: true };
  }
  return null;
}
/* The bytes of one content. If the plain address does not have them, they are asked for under an address that carries
   the content: neither the browser's own cache nor a copy half way to the server can answer it with an older file. */
function fetchContent(path, hash, plain) {
  if (!coming.has(hash)) coming.set(hash, (async () => {
    const here = await plainCopy(plain, hash);
    if (here) { await caches.open(FILES).then(c => c.put(key(hash), copy(here.bytes, here.answer))).catch(() => {}); return here; }
    const url = new URL(path.split('/').map(encodeURIComponent).join('/'), base); url.search = hash;
    let answer = null;
    for (const how of ['default', 'reload']) {
      answer = await fetch(url, { cache: how, credentials: 'same-origin' });
      if (!answer.ok) return { answer };
      const bytes = await answer.arrayBuffer();
      if (await hashOf(bytes) === hash) {
        await caches.open(FILES).then(c => c.put(key(hash), copy(bytes, answer))).catch(() => {}); // a full disk only means: ask again next time
        return { answer, bytes, right: true };
      }
      answer = copy(bytes, answer); answer.bytesRead = bytes;
    }
    return { answer, bytes: answer.bytesRead, right: false };
  })().finally(() => coming.delete(hash)));
  return coming.get(hash);
}
async function fromBuild(request, list, clientId) {
  const path = pathOf(request.url), hash = list.files[path];
  if (!hash) return null;
  const kept = await caches.open(FILES).then(c => c.match(key(hash))).catch(() => null);
  if (kept) return kept;
  const got = await fetchContent(path, hash, request.url);
  if (!got.bytes) return got.answer.clone();
  // The server has another build by now. The page may start again if it is still loading.
  if (!got.right) (await self.clients.get(clientId))?.postMessage({ type: 'another-build', path });
  return copy(got.bytes, got.answer);
}

async function newestList() { const c = await caches.open(BUILDS), r = await c.match(note('newest')); return r ? readList(c, await r.text()) : null; }

/* As before: the network decides, the kept copy only helps when it is away. This is also the way for whoever is no
   page of a known build, a worker for example. Whoever asks for the browser's own copy first gets it only after the
   server has said that it is still the right one. */
async function networkFirst(request) {
  const path = new URL(request.url).pathname;
  const revalidate = /\.(html|webmanifest|js|mjs)$/.test(path) || path.endsWith('/') || path.endsWith(LIST) || request.cache === 'force-cache';
  try { return await fetch(revalidate ? new Request(request, { cache: 'no-cache' }) : request); }
  catch (error) {
    const list = await newestList().catch(() => null), hash = list?.files[pathOf(request.url)], kept = hash && await caches.open(FILES).then(c => c.match(key(hash)));
    const any = kept || await caches.match(request, { ignoreSearch: true });
    if (any) return any;
    throw error;
  }
}

self.addEventListener('fetch', e => {
  const request = e.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(base.pathname)) return;   // never touch anything cross-origin
  if (url.pathname.includes('/api/')) return; // Account and payment responses must never be cached.
  if (request.mode === 'navigate' || url.pathname.endsWith('.html') && request.destination === 'document') {
    const { settled, answer } = visit(request, e.resultingClientId);
    e.waitUntil(settled); e.respondWith(answer); return;
  }
  const path = pathOf(request.url);
  if (path === LIST || path === 'sw.js' || path.endsWith('.webmanifest') || path.endsWith('.html')) { e.respondWith(networkFirst(request)); return; }
  e.respondWith((async () => {
    const list = await buildOf(e.clientId);
    return list && await fromBuild(request, list, e.clientId) || networkFirst(request);
  })());
});

/* After the ride has begun the page names the files it has used. On a first visit they came before this worker was
   there: they are taken from the browser's own cache (or from what the worker before this one kept), checked, and kept
   by content, a few per message. {done:true} afterwards throws away what no open page's list names any more. */
async function keep(client, message) {
  const answer = { type: 'kept', kept: 0, had: 0, other: 0 };
  let list = await buildOf(client.id);
  if (!list) {
    // Which build is this page? The browser's own copy is the page that runs.
    const name = pathOf(client.url) || 'index.html';
    const [page, files] = await Promise.all([fetch(new Request(client.url.split('#')[0], { cache: 'force-cache' })), askList(30000)]);
    const bytes = await page.arrayBuffer();
    if (!files || files.pages[name] !== await hashOf(bytes)) return { ...answer, unknown: true };
    clientsBuild.set(client.id, Promise.resolve(list = await remember(name, page, bytes, files, client.id)));
  }
  const store = await caches.open(FILES);
  for (const url of message.urls || []) {
    const hash = list.files[pathOf(url)];
    if (!hash) continue;
    if (await store.match(key(hash))) { answer.had++; continue; }
    const here = await plainCopy(url, hash);
    if (!here) { answer.other++; continue; }
    await store.put(key(hash), copy(here.bytes, here.answer)); answer.kept++;
  }
  if (message.done) await sweep();
  return answer;
}
async function sweep() {
  const open = new Set((await self.clients.matchAll({ includeUncontrolled: true })).map(c => c.id)), builds = await caches.open(BUILDS), lists = new Set(), wanted = new Set();
  for (const id of clientsBuild.keys()) if (!open.has(id)) clientsBuild.delete(id);
  for (const request of await builds.keys()) {
    const [, kind, id] = request.url.match(/@(client|page|newest)\/?(.*)$/) || [];
    if (!kind) continue;
    if (kind === 'client' && !open.has(decodeURIComponent(id))) { await builds.delete(request); continue; }
    const r = await builds.match(request); lists.add(kind === 'page' ? r.headers.get('X-List') : await r.text());
  }
  for (const id of lists) for (const hash of Object.values((await readList(builds, id))?.files || {})) wanted.add(hash);
  if (!wanted.size) return;
  for (const request of await builds.keys()) { const id = request.url.split('@list/')[1]; if (id && !lists.has(id)) await builds.delete(request); }
  const store = await caches.open(FILES);
  for (const request of await store.keys()) if (!wanted.has(request.url.split('@content/')[1])) await store.delete(request);
  await caches.delete(OLD);
}
self.addEventListener('message', e => {
  if (e.data?.type !== 'keep' || !e.source) return;
  e.waitUntil(keep(e.source, e.data).catch(error => ({ type: 'kept', error: String(error) })).then(answer => e.source.postMessage({ ...answer, id: e.data.id })));
});
