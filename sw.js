// Hors connexion : réseau d'abord, copie locale en secours. (Ne stocke que les fichiers de l'appli, jamais tes données.)
const NOM = "fge-20261225-1916-1fdfcdb1";
const FICHIERS = ["./", "index.html", "styles.css", "src/themes.js", "src/crypto.js", "src/vault.js", "src/app.js", "manifest.webmanifest", "icons/logo.svg", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(NOM).then((c) => c.addAll(FICHIERS))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("fge-") && k !== NOM).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== self.location.origin) return; // jamais de cache pour la météo
  const reseau = fetch(e.request, { cache: "no-store" }).then((r) => { if (r.ok) { const c = r.clone(); caches.open(NOM).then((x) => x.put(e.request, c)); } return r; });
  // réseau très faible : au bout de 3 s on ouvre la copie gardée sur le téléphone
  const copie = () => caches.open(NOM).then((x) => x.match(e.request, { ignoreSearch: true }));
  const secours = new Promise((ok) => setTimeout(ok, 3000)).then(copie).then((hit) => hit || reseau);
  e.respondWith(Promise.race([reseau, secours]).catch(copie));
});
