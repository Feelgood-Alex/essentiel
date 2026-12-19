// Hors connexion : réseau d'abord, copie locale en secours. (Ne stocke que les fichiers de l'appli, jamais tes données.)
const NOM = "fge-20261219-2116-acc32939";
const FICHIERS = ["./", "index.html", "styles.css", "src/themes.js", "src/crypto.js", "src/vault.js", "src/app.js", "manifest.webmanifest", "icons/logo.svg", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(NOM).then((c) => c.addAll(FICHIERS))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== NOM).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== self.location.origin) return; // jamais de cache pour la météo
  e.respondWith(fetch(e.request, { cache: "no-store" }).then((r) => { const c = r.clone(); caches.open(NOM).then((x) => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
