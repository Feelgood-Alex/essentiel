// Chiffrement : uniquement l'API standard WebCrypto du navigateur (AES-256-GCM, PBKDF2-SHA256).
// Rien d'inventé. Une clé maître aléatoire chiffre les données ; elle est elle-même
// « enveloppée » par le code (PIN) ET par la clé de récupération. Changer de code = ré-envelopper.
const FGE_CRYPTO = (() => {
  const enc = new TextEncoder(), dec = new TextDecoder();
  const toB64 = (buf) => { const u = new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
  const ITER = 600000;
  const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 signes, sans I O 0 1

  async function kek(secret, salt, iter) {
    const base = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  const newMaster = () => crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  const importMaster = (raw) => crypto.subtle.importKey("raw", raw, { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  async function wrap(master, secret) {
    const salt = rnd(16), iv = rnd(12), k = await kek(secret, salt, ITER);
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, await crypto.subtle.exportKey("raw", master));
    return { salt: toB64(salt), iter: ITER, iv: toB64(iv), ct: toB64(ct) };
  }
  async function unwrap(w, secret) {
    const k = await kek(secret, fromB64(w.salt), w.iter);
    return importMaster(await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(w.iv) }, k, fromB64(w.ct)));
  }
  async function encryptJSON(master, obj) {
    const iv = rnd(12);
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, master, enc.encode(JSON.stringify(obj)));
    return { iv: toB64(iv), ct: toB64(ct) };
  }
  async function decryptJSON(master, p) {
    return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(p.iv) }, master, fromB64(p.ct))));
  }
  function newRecoveryKey() { // 25 signes = 125 bits, affichés par groupes de 5
    const r = rnd(25); let s = ""; for (const b of r) s += ALPHA[b % 32];
    return s.match(/.{5}/g).join("-");
  }
  const normKey = (s) => String(s).toUpperCase().replace(/[^A-Z0-9]/g, "");
  const exportRaw = async (m) => toB64(await crypto.subtle.exportKey("raw", m));
  return { newMaster, importMaster, wrap, unwrap, encryptJSON, decryptJSON, newRecoveryKey, normKey, exportRaw, toB64, fromB64 };
})();
