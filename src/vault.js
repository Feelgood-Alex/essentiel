// Coffre : stockage IndexedDB (tout chiffré), verrouillage, sauvegarde. Aucun effacement automatique.
const FGE_VAULT = (() => {
  const C = FGE_CRYPTO;
  let master = null, meta = null, data = null, timer = null;

  const open = () => new Promise((ok, ko) => { const r = indexedDB.open("fge", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  const get = async (k) => { const d = await open(); return new Promise((ok, ko) => { const r = d.transaction("kv").objectStore("kv").get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }); };
  const put = async (k, v) => { const d = await open(); return new Promise((ok, ko) => { const t = d.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = ok; t.onerror = () => ko(t.error); }); };
  const saveMeta = () => put("meta", meta);
  const defaults = () => ({ autoLock: "1", lastBackup: null, fails: 0, lockUntil: 0 });

  async function init() { meta = (await get("meta")) || null; return !!meta; }
  const exists = () => !!meta;
  const hasPin = () => !!(meta && meta.wrappedPin);
  const settings = () => (meta ? meta.settings : defaults());
  const unlocked = () => !!master;
  const getData = () => data;
  async function setSetting(k, v) { meta.settings[k] = v; await saveMeta(); }

  async function install(newMaster, wrappedRec, pin, d) {
    master = newMaster; data = d;
    meta = { v: 1, wrappedRec, wrappedPin: pin ? await C.wrap(master, pin) : null, rawKey: pin ? null : await C.exportRaw(master), settings: defaults() };
    await saveMeta(); await put("data", await C.encryptJSON(master, data));
  }
  async function create(pin) {
    const m = await C.newMaster(), rec = C.newRecoveryKey();
    await install(m, await C.wrap(m, C.normKey(rec)), pin, { items: [], moments: [], recovery: rec });
    return rec;
  }
  async function loadData() { data = await C.decryptJSON(master, await get("data")); return data; }
  async function openWithoutPin() { master = await C.importMaster(C.fromB64(meta.rawKey)); return loadData(); }

  async function unlockPin(pin) {
    const s = meta.settings, now = Date.now();
    if (s.lockUntil > now) throw { code: "wait", seconds: Math.ceil((s.lockUntil - now) / 1000) };
    try { master = await C.unwrap(meta.wrappedPin, pin); }
    catch (e) {
      s.fails++; if (s.fails >= 5) s.lockUntil = now + Math.min(900, 30 * 2 ** (s.fails - 5)) * 1000;
      await saveMeta(); throw { code: "wrong" };
    }
    s.fails = 0; s.lockUntil = 0; await saveMeta(); return loadData();
  }
  async function unlockRecovery(key) {
    try { master = await C.unwrap(meta.wrappedRec, C.normKey(key)); } catch (e) { throw { code: "wrong" }; }
    return loadData();
  }
  async function setPin(pin) { meta.wrappedPin = await C.wrap(master, pin); meta.rawKey = null; await saveMeta(); }
  async function removePin() { meta.bio = null; meta.rawKey = await C.exportRaw(master); meta.wrappedPin = null; await saveMeta(); }
  // Face ID / empreinte : passkey WebAuthn + extension PRF -> secret propre à l'appareil qui enveloppe la clé maître.
  const hasBio = () => !!(meta && meta.bio);
  const bioSupported = async () => !!(window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()));
  const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
  async function bioSecret(id, salt) {
    const r = await navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: "public-key", id }], userVerification: "required", timeout: 60000, extensions: { prf: { eval: { first: salt } } } } });
    const f = r.getClientExtensionResults().prf;
    if (!f || !f.results || !f.results.first) throw { code: "noprf" };
    return "bio:" + C.toB64(f.results.first);
  }
  async function enableBio() {
    const salt = rnd(32);
    const cred = await navigator.credentials.create({ publicKey: { rp: { name: "Feel Good Essentiel", id: location.hostname }, user: { id: rnd(16), name: "moi", displayName: "Moi" }, challenge: rnd(32),
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged", requireResidentKey: false }, extensions: { prf: {} } } });
    const ext = cred.getClientExtensionResults().prf;
    if (!ext || !ext.enabled) throw { code: "noprf" };
    const id = new Uint8Array(cred.rawId);
    meta.bio = { id: C.toB64(id), salt: C.toB64(salt), wrapped: await C.wrap(master, await bioSecret(id, salt)) };
    await saveMeta();
  }
  async function unlockBio() { const b = meta.bio; master = await C.unwrap(b.wrapped, await bioSecret(C.fromB64(b.id), C.fromB64(b.salt))); return loadData(); }
  async function removeBio() { meta.bio = null; await saveMeta(); }
  function lock() { master = null; data = null; }

  function save() { clearTimeout(timer); timer = setTimeout(flush, 300); }
  async function flush() { clearTimeout(timer); timer = null; if (master && data) await put("data", await C.encryptJSON(master, data)); }

  // Sauvegarde : ne contient QUE la clé maître enveloppée par la clé de récupération (jamais le code).
  async function exportBackup() {
    await flush();
    const p = await C.encryptJSON(master, data);
    return new Blob([JSON.stringify({ app: "feel-good-essentiel", v: 1, date: new Date().toISOString(), wrappedMaster: meta.wrappedRec, iv: p.iv, ct: p.ct })], { type: "application/octet-stream" });
  }
  async function readBackup(text, recKey) {
    let f; try { f = JSON.parse(text); } catch (e) { throw { code: "format" }; }
    if (f.app !== "feel-good-essentiel" || !f.wrappedMaster) throw { code: "format" };
    let m; try { m = await C.unwrap(f.wrappedMaster, C.normKey(recKey)); } catch (e) { throw { code: "wrong" }; }
    let d; try { d = await C.decryptJSON(m, f); } catch (e) { throw { code: "format" }; }
    return { m, d, wrapped: f.wrappedMaster };
  }
  const installBackup = (b, pin) => install(b.m, b.wrapped, pin, b.d);
  async function wipe() { master = null; data = null; meta = null; await new Promise((ok) => { const r = indexedDB.deleteDatabase("fge"); r.onsuccess = r.onerror = r.onblocked = ok; }); }

  return { hasBio, bioSupported, enableBio, unlockBio, removeBio, init, exists, hasPin, settings, setSetting, unlocked, getData, create, openWithoutPin, unlockPin, unlockRecovery, setPin, removePin, lock, save, flush, exportBackup, readBackup, installBackup, wipe };
})();
