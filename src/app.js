// Feel Good Essentiel : écrans, verrou, sauvegarde. Les données vivent dans le coffre chiffré (vault.js).
const $ = (s) => document.querySelector(s);
const app = $("#app"), gate = $("#gate"), cover = $("#cover");
const V = FGE_VAULT;
const VERSION = "20261218-2020-13464cf7";
let view = "jour", D = null, jourVu = null;
const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const aujourdhui = () => ymd(new Date());
const deplacer = (j, n) => { const [y, m, d] = j.split("-").map(Number); return ymd(new Date(y, m - 1, d + n)); }; // D = données déchiffrées, seulement quand l'appli est ouverte

/* ---------- Thème (non sensible : localStorage) ---------- */
function setTheme(id) {
  const t = THEMES.find((x) => x.id === id) || THEMES[0];
  document.body.dataset.theme = t.id; $("#meta-theme").content = t.bg;
  try { localStorage.setItem("fge-theme", t.id); } catch (e) {}
}
try { setTheme(localStorage.getItem("fge-theme") || "aube"); } catch (e) { setTheme("aube"); }

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const persist = () => V.save();

/* ---------- Écrans plein cadre ---------- */
function show(html) { gate.innerHTML = `<div class="screen">${html}</div>`; gate.hidden = false; document.body.classList.add("gated"); gate.scrollTop = 0; }
function hideGate() { gate.hidden = true; gate.innerHTML = ""; document.body.classList.remove("gated"); }
function ask(html, buttons) { // écran avec boutons -> promesse de l'id du bouton cliqué
  return new Promise((res) => {
    show(html + `<div class="grow"></div>` + buttons.map((b) => `<button class="${b.link ? "link" : "btn"} ${b.cls || ""}" data-id="${b.id}">${b.label}</button>`).join(""));
    gate.querySelectorAll("[data-id]").forEach((el) => (el.onclick = () => res(el.dataset.id)));
  });
}
const sunHead = `<div class="sun"></div>`;

/* Clavier à chiffres. validate(pin) -> null si ok, sinon message. */
function pinScreen({ title, sub = "", validate, cancel, forgot, bio }) {
  return new Promise((res) => {
    let v = "", busy = false;
    show(`${sunHead}<h1>${title}</h1><p>${sub}</p><div class="dots" id="dots">${"<i></i>".repeat(6)}</div><p class="msg" id="msg"></p>
      <div class="pad">${[1,2,3,4,5,6,7,8,9].map((n) => `<button data-n="${n}">${n}</button>`).join("")}<button class="blank"></button><button data-n="0">0</button><button data-del aria-label="Effacer">⌫</button></div>
      <div class="grow"></div>${bio ? `<button class="link" id="b-bio">Utiliser Face ID / empreinte</button>` : ""}${forgot ? `<button class="link" id="b-forgot">Code oublié ?</button>` : ""}${cancel ? `<button class="link" id="b-cancel">${cancel}</button>` : ""}`);
    const dots = () => gate.querySelectorAll("#dots i").forEach((d, i) => d.classList.toggle("on", i < v.length));
    const msg = (t) => ($("#msg").textContent = t);
    async function press(n) {
      if (busy || v.length >= 6) return; v += n; dots(); msg("");
      if (v.length < 6) return;
      busy = true; msg("…");
      const err = validate ? await validate(v) : null;
      if (!err) return res({ pin: v });
      $("#dots").classList.add("err"); setTimeout(() => $("#dots") && $("#dots").classList.remove("err"), 400);
      msg(err); v = ""; dots(); busy = false;
    }
    gate.querySelectorAll("[data-n]").forEach((b) => (b.onclick = () => press(b.dataset.n)));
    gate.querySelector("[data-del]").onclick = () => { if (!busy) { v = v.slice(0, -1); dots(); } };
    if ($("#b-bio")) { const go = async (auto) => { if (busy) return; busy = true; const ok = await bio(); busy = false; if (ok) res({ bio: true }); else if (!auto) msg("Ça n'a pas fonctionné. Tu peux utiliser ton code."); }; $("#b-bio").onclick = () => go(false); setTimeout(() => go(true), 350); }
    if ($("#b-cancel")) $("#b-cancel").onclick = () => res({ cancel: true });
    if ($("#b-forgot")) $("#b-forgot").onclick = () => res({ forgot: true });
    window.onkeydown = (e) => { if (gate.hidden) { window.onkeydown = null; return; } if (/^\d$/.test(e.key)) press(e.key); else if (e.key === "Backspace" && !busy) { v = v.slice(0, -1); dots(); } };
  });
}
async function choosePin(title, cancel) { // demande deux fois le même code
  for (;;) {
    const a = await pinScreen({ title, sub: "6 chiffres, faciles à retenir pour toi.", cancel });
    if (a.cancel) return null;
    const b = await pinScreen({ title: "Une seconde fois", sub: "Pour être sûr de ne pas se tromper.", cancel: "Recommencer", validate: (p) => (p === a.pin ? null : "Ce n'est pas tout à fait le même. On réessaie.") });
    if (!b.cancel) return a.pin;
  }
}
function textScreen({ title, sub, placeholder, button, cancel, validate }) {
  return new Promise((res) => {
    show(`${sunHead}<h1>${title}</h1><p>${sub}</p><input class="field" id="tx" placeholder="${placeholder}" autocomplete="off" autocapitalize="characters" spellcheck="false"><p class="msg" id="msg"></p><div class="grow"></div>
      <button class="btn" id="ok">${button}</button><button class="link" id="no">${cancel}</button>`);
    $("#no").onclick = () => res(null);
    $("#ok").onclick = async () => { const v = $("#tx").value.trim(); if (!v) return; $("#msg").textContent = "…"; const e = await validate(v); if (e) $("#msg").textContent = e; else res(v); };
    $("#tx").onkeydown = (e) => { if (e.key === "Enter") $("#ok").click(); };
  });
}
async function shareOrDownload(blob, name) {
  const file = new File([blob], name, { type: "application/octet-stream" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return true; } catch (e) { if (e.name === "AbortError") return false; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true;
}
const pickFile = () => new Promise((res) => { const i = document.createElement("input"); i.type = "file"; i.onchange = () => res(i.files[0] || null); i.click(); });

/* ---------- Installation sur l'écran d'accueil ---------- */
const installee = () => (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
let invite = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); invite = e; });
async function guideInstall() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const lien = location.origin + location.pathname;
  const e1 = `<div class="choice"><b>1.</b> Ouvre ce lien dans <b>Safari</b> (pas depuis Messages, WhatsApp ou Mail, qui l'ouvrent dans une mini-fenêtre sans l'option).<div class="reckey" style="font-size:.9rem;margin:10px 0 8px;padding:12px 8px">${esc(lien)}</div><button class="btn ghost" id="b-copy" style="margin-top:0;padding:12px">Copier le lien</button></div>`;
  const etapes = ios
    ? e1 + `<div class="choice"><b>2.</b> Touche le bouton Partager <b>⬆︎</b> en haut ou en bas de l'écran.</div><div class="choice"><b>3.</b> Touche <b>« Afficher plus »</b> (ou <b>« Plus »</b>) dans la liste des actions : <b>« Sur l'écran d'accueil »</b> s'y cache.</div><div class="choice"><b>4.</b> Touche <b>Ajouter</b>. Puis ouvre l'appli depuis son icône.</div>`
    : e1 + `<div class="choice"><b>2.</b> Dans le menu du navigateur (⋮), choisis <b>« Installer l'application »</b> ou <b>« Ajouter à l'écran d'accueil »</b>.</div>`;
  const btns = [{ id: "go", label: "Je l'ai installée, je continue" }, { id: "skip", label: "Continuer sans installer", link: true }];
  if (invite) btns.unshift({ id: "inst", label: "Installer maintenant", cls: "ghost" });
  for (;;) {
    const pa = ask(`${sunHead}<h1>Installe-la d'abord</h1><p>Pour qu'elle ait son icône et garde bien tes données, ajoute-la à ton écran d'accueil <b>avant</b> de commencer. Sur iPhone, Safari ne le propose pas tout seul.</p>${etapes}<p>Ouvre-la ensuite depuis l'icône : c'est elle qui aura ton espace personnel.</p>`, btns);
    const cp = $("#b-copy");
    if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(lien); cp.textContent = "Lien copié ✓"; } catch (e) { cp.textContent = "Appui long sur le lien pour le copier"; } };
    const a = await pa;
    if (a === "inst") { invite.prompt(); await invite.userChoice; invite = null; btns.shift(); continue; }
    return;
  }
}

/* ---------- Première ouverture ---------- */
const CARTES = [
  { t: "Voir ce que tu fais déjà", h: `<p>Feel Good Essentiel est un petit carnet pour <b>alléger la charge mentale</b> : tout poser quelque part, voir ce qui est fait, garder ce qui fait du bien.</p><p>Pas de score, pas de série à tenir, pas de culpabilité. Une journée sans rien de noté reste une journée qui compte.</p>` },
  { t: "Pourquoi elle existe", h: `<p>Elle est née d'une période difficile, où l'on ne voit plus que ce qu'il reste à faire et où l'on oublie ce qui s'est bien passé.</p><p>Elle sert aussi à toute personne qui veut simplement <b>s'organiser sans se surcharger</b>, même quand tout va bien : une liste légère, et la mémoire de ce qui compte.</p>` },
  { t: "Inspirée de la TCC", h: `<p>Les thérapies cognitivo-comportementales (TCC) utilisent notamment l'<b>activation comportementale</b> : recommencer par de petites actions, sans attendre d'avoir la motivation, puis remarquer ce qui fait du bien.</p><p>Cette appli s'en inspire comme <b>outil d'organisation et de recul</b>. Elle ne soigne pas et ne remplace pas un professionnel de santé. En cas de détresse : 3114 (prévention du suicide), 15 ou 112 en urgence.</p>` },
  { t: "Comment ça marche", h: `<p><b>Mon jour</b> : note ce que tu veux, coche quand c'est fait. Ce qui est fait s'affiche d'abord. Rien n'est obligatoire.</p><p>Avec les flèches ‹ › tu retrouves les jours passés. Un « Resté en idée » n'est jamais un échec.</p><p>Bientôt : <b>Highlights</b> (moments qui comptent), <b>Bilan</b> du soir, <b>Demain</b> et <b>Journal</b>.</p>` },
  { t: "Rubriques facultatives et vie privée", h: `<p>Certaines rubriques plus privées (santé, habitudes, intimité) pourront être activées plus tard, <b>seulement si tu le veux</b>. Elles sont désactivées au départ, jamais sur l'écran d'accueil, et leur nom et leurs symboles sont à ton choix.</p><p>Tout reste <b>chiffré sur ton téléphone</b>, avec un code si tu le souhaites. Rien n'est envoyé ailleurs sans que tu le décides.</p>` }
];
async function presentation(relecture) {
  let i = 0;
  for (;;) {
    const c = CARTES[i], last = i === CARTES.length - 1;
    const btns = last ? (relecture ? [{ id: "close", label: "Fermer" }] : [{ id: "go", label: "Commencer" }, { id: "restore", label: "J'ai déjà une sauvegarde", link: true }]) : [{ id: "next", label: "Suivant" }, ...(relecture ? [] : [{ id: "skip", label: "Passer", link: true }])];
    if (i > 0) btns.push({ id: "prev", label: "Retour", link: true });
    const a = await ask(`${sunHead}<h1>${c.t}</h1>${c.h}<div class="idots">${CARTES.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div>`, btns);
    if (a === "next") i++; else if (a === "prev") i--; else if (a === "skip") i = CARTES.length - 1; else return a;
  }
}
async function accueil() {
  if (!installee()) await guideInstall();
  const a = await presentation(false);
  return a === "go" ? creation() : restauration(true);
}
async function creation() {
  const a = await ask(`${sunHead}<h1>Un code pour t'ouvrir la porte ?</h1><p>Un code à 6 chiffres protège l'ouverture de l'appli : utile si quelqu'un regarde ton écran.</p><p>Tu pourras l'ajouter, le changer ou le retirer plus tard dans les réglages.</p>`,
    [{ id: "pin", label: "Choisir un code" }, { id: "later", label: "Plus tard", link: true }]);
  let pin = null;
  if (a === "pin") { pin = await choosePin("Choisis ton code", "Annuler"); if (!pin) return creation(); }
  const rec = await V.create(pin); D = V.getData();
  await cleRecuperation(rec);
  if (pin) await proposerBio();
  await choixSauvegarde();
  hideGate(); ouvrir();
}
async function proposerBio() {
  if (!(await V.bioSupported())) return;
  const a = await ask(`${sunHead}<h1>Ouvrir d'un regard ?</h1><p>Tu peux ouvrir l'appli avec Face ID ou ton empreinte, en gardant le code en secours.</p>`, [{ id: "yes", label: "Activer" }, { id: "no", label: "Plus tard", link: true }]);
  if (a === "yes") await essaiBio();
}
async function essaiBio() {
  let t = "C'est activé. Tu peux désormais ouvrir l'appli d'un regard ou d'un doigt.";
  try { await V.enableBio(); } catch (e) {
    const d = (e && (e.name || e.code)) || "inconnu";
    t = e && e.code === "noprf" ? "Cet appareil ou cette version d'iOS ne le permet pas encore pour une appli web (il faut iOS 18 ou plus). Ton code reste actif, rien n'est perdu."
      : e && e.name === "NotAllowedError" ? "Ça a été annulé ou refusé. Quand l'iPhone propose d'enregistrer une clé d'accès, touche « Continuer » puis valide avec Face ID. Il faut aussi que le « Trousseau iCloud » soit activé (Réglages > ton nom > iCloud > Mots de passe et trousseau)."
      : "Ça n'a pas été activé. Ton code reste actif, tu pourras réessayer dans les réglages.";
    t += `<br><small style="color:var(--muted)">Détail : ${esc(d)}</small>`;
  }
  await ask(`${sunHead}<h1>Face ID / empreinte</h1><p>${t}</p>`, [{ id: "ok", label: "D'accord" }]);
}
async function cleRecuperation(rec) {
  for (;;) {
    const a = await ask(`${sunHead}<h1>Ta clé de récupération</h1><p>C'est ton filet de sécurité : elle rouvre tes données si tu oublies ton code, et elle ouvre tes sauvegardes.</p><div class="reckey">${rec}</div>
      <p>Note-la ailleurs que sur ce téléphone (carnet, gestionnaire de mots de passe). <b>Si tu perds le code et cette clé, personne ne peut récupérer tes données</b>, pas même moi.</p>`,
      [{ id: "copy", label: "Copier la clé", cls: "ghost" }, { id: "ok", label: "Je l'ai gardée" }]);
    if (a === "ok") return;
    try { await navigator.clipboard.writeText(rec); } catch (e) {}
  }
}
async function choixSauvegarde() {
  await ask(`${sunHead}<h1>Tes sauvegardes</h1><p>Sans sauvegarde, perdre ou casser le téléphone fait perdre tes souvenirs. Une sauvegarde est un fichier chiffré que <b>tu</b> ranges où tu veux (iCloud Drive, Fichiers, ton Mac, Google Drive via l'app).</p>
    <div class="choice sel"><b>Fichier que je range moi-même</b><small>Disponible maintenant. Un geste dans Réglages > Sauvegarde.</small></div>
    <div class="choice" style="opacity:.55"><b>Connexion directe à Google Drive</b><small>Bientôt. Elle demandera de créer un accès gratuit chez Google.</small></div>
    <p>Rien n'est envoyé nulle part sans que tu le décides. Tu choisiras quand faire ta première sauvegarde.</p>`, [{ id: "ok", label: "C'est noté" }]);
}

/* ---------- Restauration d'une sauvegarde ---------- */
async function restauration(fresh) {
  const file = await pickFile(); if (!file) return fresh ? accueil() : false;
  const text = await file.text(); let parsed = null;
  const key = await textScreen({ title: "Ta clé de récupération", sub: "Celle notée à la création, par groupes de 5 signes.", placeholder: "XXXXX-XXXXX-XXXXX-XXXXX-XXXXX", button: "Ouvrir la sauvegarde", cancel: "Annuler",
    validate: async (k) => { try { parsed = await V.readBackup(text, k); return null; } catch (e) { return e.code === "format" ? "Ce fichier ne semble pas être une sauvegarde Feel Good." : "Cette clé ne correspond pas. Vérifie les signes, sans te presser."; } } });
  if (!key) return fresh ? accueil() : false;
  if (!fresh) {
    const a = await ask(`${sunHead}<h1>Remplacer tes données ?</h1><p>La sauvegarde (${parsed.d.items.length} lignes, ${parsed.d.moments.length} moments) va remplacer ce qui est dans l'appli en ce moment. Pense à faire une sauvegarde de l'état actuel avant, si tu veux le garder.</p>`,
      [{ id: "ok", label: "Remplacer par la sauvegarde", cls: "danger-btn" }, { id: "no", label: "Annuler", link: true }]);
    if (a !== "ok") return false;
  }
  const a = await ask(`${sunHead}<h1>Sauvegarde ouverte</h1><p>Veux-tu protéger l'appli avec un code sur cet appareil ?</p>`, [{ id: "pin", label: "Choisir un code" }, { id: "later", label: "Plus tard", link: true }]);
  const pin = a === "pin" ? await choosePin("Choisis ton code", "Plus tard") : null;
  await V.installBackup(parsed, pin); D = V.getData(); hideGate(); ouvrir(); return true;
}

/* ---------- Verrouillage ---------- */
async function verrou() {
  D = null; app.innerHTML = "";
  for (;;) {
    const r = await pinScreen({ title: "Bonjour", sub: "Entre ton code.", forgot: true, bio: V.hasBio() ? async () => { try { D = await V.unlockBio(); return true; } catch (e) { return false; } } : null,
      validate: async (p) => { try { D = await V.unlockPin(p); return null; } catch (e) { return e.code === "wait" ? `Un petit moment avant de réessayer (${e.seconds} s).` : "Ce n'est pas le bon code. Pas de souci, réessaie."; } } });
    if (r.pin || r.bio) break;
    if (r.forgot) {
      const k = await textScreen({ title: "Code oublié ?", sub: "Pas de souci. Entre ta clé de récupération, tu choisiras ensuite un nouveau code.", placeholder: "XXXXX-XXXXX-XXXXX-XXXXX-XXXXX", button: "Continuer", cancel: "Retour",
        validate: async (k) => { try { D = await V.unlockRecovery(k); return null; } catch (e) { return "Cette clé ne correspond pas. Vérifie les signes, sans te presser."; } } });
      if (!k) continue;
      const pin = await choosePin("Nouveau code", null); await V.setPin(pin); break;
    }
  }
  hideGate(); ouvrir();
}
function ouvrir() { view = "jour"; jourVu = aujourdhui(); migrerCats(); document.querySelectorAll("#tabs button").forEach((x, i) => x.classList.toggle("on", i === 0)); render(); }
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (!V.exists() || !V.hasPin()) return;
  if (document.hidden) { hiddenAt = Date.now(); cover.hidden = false; V.flush(); if (V.settings().autoLock === "now" && V.unlocked()) { V.lock(); verrou(); } }
  else {
    cover.hidden = true;
    const m = V.settings().autoLock;
    if (V.unlocked() && m !== "never" && m !== "now" && Date.now() - hiddenAt > Number(m) * 60000) { V.lock(); verrou(); }
  }
});
window.addEventListener("pagehide", () => V.flush());

/* ---------- Météo discrète (Open-Meteo, gratuit, sans clé). Seul le nom de la ville part pour la recherche, puis les coordonnées de la ville. ---------- */
const WMO = (c, jour) => c === 0 ? [jour ? "☀️" : "🌙", "Dégagé"] : c <= 2 ? [jour ? "🌤️" : "☁️", "Peu nuageux"] : c === 3 ? ["☁️", "Couvert"] : c <= 48 ? ["🌫️", "Brouillard"] : c <= 57 ? ["🌦️", "Bruine"] : c <= 67 ? ["🌧️", "Pluie"] : c <= 77 ? ["🌨️", "Neige"] : c <= 82 ? ["🌦️", "Averses"] : c <= 86 ? ["🌨️", "Averses de neige"] : ["⛈️", "Orage"];
let meteoCache = null;
function meteoHtml(m) { return m ? `<span aria-hidden="true">${m.icone}</span> ${m.temp}°` : ""; }
async function chargerMeteo() {
  const el = $("#meteo"); if (!el || !D.weather) return;
  if (meteoCache && Date.now() - meteoCache.t < 1800000) { el.innerHTML = meteoHtml(meteoCache); el.title = meteoCache.label + " · " + D.weather.nom; return; }
  try {
    const w = D.weather, r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${w.lat}&longitude=${w.lon}&current=temperature_2m,weather_code,is_day&timezone=auto`);
    const c = (await r.json()).current, [icone, label] = WMO(c.weather_code, c.is_day);
    meteoCache = { icone, label, temp: Math.round(c.temperature_2m), t: Date.now() };
    const e2 = $("#meteo"); if (e2) { e2.innerHTML = meteoHtml(meteoCache); e2.title = label + " · " + w.nom; }
  } catch (e) { /* hors connexion : on n'affiche rien */ }
}
async function choisirVille() {
  let res = [];
  const q = await textScreen({ title: "Ta ville", sub: "Elle sert à afficher la météo en haut de Mon jour. Seul son nom est envoyé à Open-Meteo, un service gratuit. Rien d'autre.", placeholder: "Ex. Rouen", button: "Chercher", cancel: "Annuler",
    validate: async (v) => { try { const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(v)}&count=5&language=fr`); res = (await r.json()).results || []; return res.length ? null : "Je n'ai pas trouvé cette ville. Essaie une autre orthographe."; } catch (e) { return "Pas de connexion pour le moment."; } } });
  if (!q) return;
  let v = res[0];
  if (res.length > 1) {
    const id = await ask(`${sunHead}<h1>Laquelle ?</h1>`, [...res.map((x, i) => ({ id: String(i), label: esc([x.name, x.admin1, x.country].filter(Boolean).join(", ")), cls: "ghost" })), { id: "no", label: "Annuler", link: true }]);
    if (id === "no") return; v = res[Number(id)];
  }
  D.weather = { nom: v.name, lat: Math.round(v.latitude * 100) / 100, lon: Math.round(v.longitude * 100) / 100 }; meteoCache = null; persist();
}

/* ---------- Catégories et idées (pour ne pas tout saisir) ---------- */
const CATS = [
  { id: "objectifs", nom: "Objectifs", sous: "Un petit pas vers ce qui compte", e: "🎯", idees: ["Écrire mon objectif en une phrase", "Lister 3 étapes pour y arriver", "Fixer une date pour la première étape", "Bloquer 30 minutes pour m'y consacrer", "Contacter quelqu'un qui peut m'aider", "Acheter ou préparer ce qu'il me manque", "Faire la première étape", "Noter ce que j'ai déjà accompli"] },
  { id: "missions", nom: "Missions", sous: "Ce qu'il y a à faire", e: "✅", idees: ["Réparer un mur", "Ranger une pièce", "Traiter mes mails", "Appeler pour un rendez-vous", "Faire une lessive", "Préparer un repas", "Faire un paiement", "Sortir les poubelles", "Prendre une douche"] },
  { id: "plaisir", nom: "Plaisir", sous: "Ce qui fait du bien", e: "🎧", idees: ["Lire quelques pages", "Écouter de la musique", "Jouer d'un instrument", "Sortir marcher 10 minutes", "Faire du sport", "Boire un café tranquillement", "Regarder un film", "Prendre un bain"] },
  { id: "societe", nom: "Société", sous: "Les gens qui comptent", e: "👥", idees: ["Appeler quelqu'un", "Écrire à un ami", "Un moment avec mes enfants", "Voir de la famille", "Inviter quelqu'un", "Rendre visite à quelqu'un"] }
];
// Anciennes catégories -> piliers (les données déjà enregistrées suivent)
const ANCIENNES = { maison: "missions", papiers: "missions", soin: "missions", dehors: "plaisir", proches: "societe", projets: "objectifs" };
function migrerCats() {
  let ch = false;
  D.items.forEach((i) => { if (i.cat && ANCIENNES[i.cat]) { i.cat = ANCIENNES[i.cat]; ch = true; } });
  if (D.idees) for (const k of Object.keys(D.idees)) if (ANCIENNES[k]) { D.idees[ANCIENNES[k]] = [...(D.idees[ANCIENNES[k]] || []), ...D.idees[k]]; delete D.idees[k]; ch = true; }
  D.moments = D.moments || [];
  if (D.moments.some((m) => typeof m === "string")) { D.moments = D.moments.map((m) => (typeof m === "string" ? { id: newId(), text: m, jour: aujourdhui() } : m)); ch = true; }
  if (ch) persist();
}
const catDe = (id) => CATS.find((c) => c.id === id);
const chips = () => `<div class="piliers">${CATS.map((c) => `<button class="pilier" data-cat="${c.id}" data-p="${c.id}"><span class="ico">${c.e}</span><b>${c.nom}</b><small>${c.sous}</small></button>`).join("")}</div>`;
function ideesScreen(catId) {
  const c = catDe(catId); D.idees = D.idees || {}; D.masquees = D.masquees || {};
  const jr = (i) => (i.jour || aujourdhui()) === jourVu;
  const rend = () => {
    const perso = D.idees[catId] || [], cachees = D.masquees[catId] || [];
    const toutes = [...c.idees.map((t) => ({ t, perso: false })), ...perso.map((t) => ({ t, perso: true }))].filter((x) => !cachees.includes(x.t));
    const trouve = (t) => D.items.find((i) => jr(i) && i.cat === catId && i.text === t);
    show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button>
      <div class="ptabs">${CATS.map((x) => `<button class="${x.id === catId ? "on" : ""}" data-pc="${x.id}">${x.e} ${x.nom}</button>`).join("")}</div>
      <h1>${c.e} ${c.nom}</h1><p>Touche une action pour l'ajouter à ta journée, touche-la encore pour la retirer. Une idée qui ne te parle pas ? Retire-la de la liste avec la croix.</p>
      <div class="ideas">${toutes.map((x, k) => `<div class="ideaw"><button class="idea ${trouve(x.t) ? "added" : ""}" data-k="${k}"><span>${trouve(x.t) ? "✓" : "＋"}</span> ${esc(x.t)}</button><button class="hide" data-h="${k}" aria-label="Retirer cette idée de la liste" title="Retirer cette idée de la liste">×</button></div>`).join("")}</div>
      ${cachees.length ? `<button class="link" id="b-show" style="text-align:left;padding:0 0 10px">Réafficher les idées retirées (${cachees.length})</button>` : ""}
      <form class="add" id="f-idee"><input id="in-idee" placeholder="Ma propre action…" autocomplete="off"><button>＋</button></form>
      <div class="grow"></div><button class="btn" id="b-ok">Terminé</button>`);
    $("#b-back").onclick = back;
    gate.querySelectorAll("[data-pc]").forEach((b) => (b.onclick = () => ideesScreen(b.dataset.pc)));
    gate.querySelectorAll(".idea").forEach((b) => (b.onclick = () => {
      const t = toutes[Number(b.dataset.k)].t, ex = trouve(t);
      if (ex) D.items = D.items.filter((i) => i !== ex); else D.items.push({ id: newId(), text: t, done: false, jour: jourVu, cat: catId });
      persist(); rend();
    }));
    gate.querySelectorAll(".hide").forEach((b) => (b.onclick = () => {
      const x = toutes[Number(b.dataset.h)];
      if (x.perso) D.idees[catId] = perso.filter((t) => t !== x.t); else (D.masquees[catId] = cachees).push(x.t);
      persist(); rend();
    }));
    if ($("#b-show")) $("#b-show").onclick = () => { D.masquees[catId] = []; persist(); rend(); };
    $("#f-idee").onsubmit = (e) => { e.preventDefault(); const v = $("#in-idee").value.trim(); if (!v) return; if (!c.idees.includes(v) && !perso.includes(v)) (D.idees[catId] = perso).push(v); if (cachees.includes(v)) D.masquees[catId] = cachees.filter((t) => t !== v); if (!trouve(v)) D.items.push({ id: newId(), text: v, done: false, jour: jourVu, cat: catId }); persist(); rend(); };
    $("#b-ok").onclick = back;
  };
  rend();
}

function momentScreen(id) {
  const m = D.moments.find((x) => x.id === id); if (!m) return;
  show(`<div class="sun"></div><h1>Ce moment</h1><textarea class="field" id="tx-m" rows="4" style="resize:vertical">${esc(m.text)}</textarea><div class="grow"></div>
    <button class="btn" id="m-ok">Enregistrer</button><button class="link" id="m-del" style="color:#C0563B">Supprimer ce moment</button><button class="link" id="m-no">Annuler</button>`);
  $("#m-ok").onclick = () => { const v = $("#tx-m").value.trim(); if (v) { m.text = v; persist(); } back(); };
  $("#m-no").onclick = back;
  $("#m-del").onclick = () => {
    show(`<div class="sun"></div><h1>Supprimer ce moment ?</h1><p>« ${esc(m.text)} » sera supprimé de ton carnet.</p><div class="grow"></div>
      <button class="btn danger-btn" id="d-yes">Oui, supprimer</button><button class="link" id="d-no">Garder</button>`);
    $("#d-yes").onclick = () => { D.moments = D.moments.filter((x) => x.id !== id); persist(); back(); };
    $("#d-no").onclick = () => momentScreen(id);
  };
}

/* ---------- Pages ---------- */
const bonjour = () => { const h = new Date().getHours(); return h < 5 ? "Douce nuit" : h < 12 ? "Bonjour" : h < 18 ? "Bon après-midi" : "Bonsoir"; };
function ligne(i) {
  return `<div class="row ${i.done ? "done" : ""}"><button class="check" data-t="${i.id}" aria-label="Fait">${i.done ? "✓" : ""}</button><span class="label" data-t="${i.id}">${i.cat && catDe(i.cat) ? `<span class="cat" title="${catDe(i.cat).nom}">${catDe(i.cat).e}</span> ` : ""}${esc(i.text)}</span><button class="x" data-d="${i.id}" aria-label="Retirer">×</button></div>`;
}
function jour() {
  const auj = jourVu === aujourdhui(), futur = jourVu > aujourdhui(), demain = deplacer(aujourdhui(), 1);
  const nDemain = D.items.filter((i) => (i.jour || "") === demain && !i.prive).length;
  const soir = new Date().getHours() >= 17, jr = (i) => (i.jour || aujourdhui()) === jourVu && !i.prive;
  const faits = D.items.filter((i) => jr(i) && i.done && !futur), reste = D.items.filter((i) => jr(i) && (futur || !i.done));
  const [y, m, dd] = jourVu.split("-").map(Number);
  const date = new Date(y, m - 1, dd).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const note = (D.notes || {})[jourVu];
  return `<div class="top"><div class="sun"></div>${D.weather ? `<div class="meteo" id="meteo"></div>` : ""}</div>
  <div class="datebar"><button data-nav="-1" aria-label="Jour précédent">‹</button><p class="date">${date}</p><button data-nav="1" aria-label="Jour suivant" ${jourVu >= demain ? "disabled" : ""}>›</button></div>
  <h1>${auj ? bonjour() + " 🙂" : futur ? "Demain 🌙" : "Ce jour-là"}</h1>
  ${auj ? `<button class="demain ${soir || !nDemain ? "hot" : ""}" data-nav="1"><span class="ico">🌙</span><span class="tx"><b>Préparer demain</b><small>${nDemain ? nDemain + " chose" + (nDemain > 1 ? "s" : "") + " prévue" + (nDemain > 1 ? "s" : "") : "Une ou deux petites choses suffisent"}</small></span><span class="go">›</span></button>` : ""}
  ${futur ? `<p class="vide" style="padding:6px 0 0">Une ou deux petites choses suffisent. Tu pourras tout changer demain.</p>` : ""}${auj ? "" : `<button class="link" data-nav="0" style="text-align:left;padding:4px 0">Revenir à aujourd'hui</button>`}
 ${auj && !reste.length && D.invite !== aujourdhui() ? `<div class="invite"><b>Qu'est-ce qui te tente aujourd'hui ?</b><p>Choisis un pilier pour voir des idées, ou écris ce que tu veux. Une seule chose suffit.</p>${chips()}<button class="link" data-a="pasauj" style="text-align:left;padding:8px 0 0">Pas aujourd'hui</button></div>` : ""}
  ${faits.length && !futur ? `<h2>${auj ? "Déjà fait" : "Fait ce jour-là"}</h2><div class="card">${faits.map(ligne).join("")}</div>` : ""}
  <h2>${auj ? "À ton rythme" : futur ? "Prévu pour demain" : "Resté en idée"}</h2><div class="card">${reste.length ? reste.map(ligne).join("") : `<p class="vide">${auj ? "Rien de prévu pour l'instant, et c'est très bien. Touche un pilier plus bas pour choisir une idée, ou écris la tienne." : futur ? "Rien pour l'instant. Choisis une idée ci-dessous, ou écris la tienne." : "Rien."}</p>`}</div>
  <h2 style="margin-top:22px">Mes piliers</h2>${chips()}
  <form class="add" id="f-add"><input id="in-add" placeholder="Ou écris ta propre idée…" autocomplete="off"><button>＋</button></form>
  ${note ? `<h2>Ce jour-là, en quelques mots</h2><div class="card"><div class="moment" style="white-space:pre-line">${esc(note)}</div></div>` : ""}
  ${!futur ? `<h2>Moments qui comptent</h2><div class="card">${D.moments.filter((m) => m.jour === jourVu).map((m) => `<div class="moment"><span class="mt">${esc(m.text)}</span><button class="x" data-m="${m.id}" aria-label="Modifier ou supprimer" style="opacity:.7">✎</button></div>`).join("") || `<p class="vide">${auj ? "Un petit moment agréable à garder ?" : "Aucun moment noté ce jour-là."}</p>`}</div>
  <form class="add" id="f-mom"><input id="in-mom" placeholder="${auj ? "Un bon moment aujourd'hui…" : "Un bon moment de ce jour-là…"}" autocomplete="off"><button class="ghost">＋</button></form>` : ""}`;
}
function reglages() {
  const cur = document.body.dataset.theme, s = V.settings(), pin = V.hasPin();
  const lb = s.lastBackup ? new Date(s.lastBackup).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "pas encore";
  const al = s.autoLock;
  return `<h1>Réglages</h1><h2>Apparence</h2><p class="note" style="margin-top:0">Choisis les couleurs qui te ressemblent. Tu peux changer quand tu veux.</p>
  <div class="themes" style="margin-top:14px">${THEMES.map((t) => `<button class="theme ${t.id === cur ? "sel" : ""}" data-theme-id="${t.id}"><div class="sw" style="background:${t.bg}"><i style="background:${t.sun}"></i><b style="background:${t.accent}"></b></div><strong>${t.nom}</strong><small>${t.desc}</small></button>`).join("")}</div>
  ${installee() ? "" : `<h2>Installation</h2><div class="card"><button class="setrow" data-a="install"><span>Ajouter à l'écran d'accueil<br><small>Pour avoir l'icône et ouvrir en plein écran</small></span><span>Voir</span></button></div>`}
  <h2>Météo</h2><div class="card"><button class="setrow" data-a="ville"><span>Ville<br><small>${D.weather ? esc(D.weather.nom) : "Aucune : la météo n'est pas affichée"}</small></span><span>${D.weather ? "Changer" : "Choisir"}</span></button>${D.weather ? `<button class="setrow" data-a="noville"><span>Retirer la météo</span></button>` : ""}</div>
  <h2>Verrouillage</h2><div class="card">
    <button class="setrow" data-a="pin"><span>Code<br><small>${pin ? "Activé" : "Pas de code : l'appli s'ouvre directement"}</small></span><span>${pin ? "Changer" : "Ajouter"}</span></button>
    ${pin ? `<div class="setrow"><span>Se verrouiller</span><select data-a="auto">${[["now", "En quittant l'appli"], ["1", "Après 1 minute"], ["5", "Après 5 minutes"], ["never", "Jamais"]].map(([v, l]) => `<option value="${v}" ${v === al ? "selected" : ""}>${l}</option>`).join("")}</select></div><button class="setrow" data-a="nopin"><span>Retirer le code</span></button>` : ""}
    ${pin ? `<button class="setrow" data-a="bio"><span>Face ID / empreinte<br><small>${V.hasBio() ? "Activé" : "Ouvrir sans taper le code"}</small></span><span>${V.hasBio() ? "Retirer" : "Activer"}</span></button>` : ""}
    <button class="setrow" data-a="rec"><span>Ma clé de récupération<br><small>La revoir ou la recopier</small></span><span>Voir</span></button></div>
  <h2>Sauvegarde</h2><div class="card">
    <div class="setrow"><span>Dernière sauvegarde<br><small>${lb}</small></span></div>
    <button class="setrow" data-a="export"><span>Faire une sauvegarde<br><small>Un fichier chiffré à ranger où tu veux</small></span><span>→</span></button>
    <button class="setrow" data-a="import"><span>Restaurer une sauvegarde</span><span>→</span></button></div>
  <p class="note">Sans sauvegarde, perdre le téléphone fait perdre les données. Le fichier s'ouvre seulement avec ta clé de récupération.</p>
  <h2>À propos</h2><div class="card"><button class="setrow" data-a="intro"><span>Revoir la présentation<br><small>À quoi sert l'appli, la TCC, les rubriques facultatives</small></span><span>Voir</span></button></div>
  <p class="note" style="text-align:center">Version ${VERSION}</p>
  <h2>Mes données</h2><div class="card"><button class="setrow danger" data-a="wipe"><span>Effacer toutes mes données</span></button></div>`;
}
function bientot(nom) { return `<div class="sun"></div><h1>${nom}</h1><p class="vide">Cette page arrive bientôt. Chaque petit pas compte.</p>`; }
function render(label) { app.innerHTML = view === "jour" ? jour() : view === "reglages" ? reglages() : bientot(label); if (view === "jour") chargerMeteo(); }

async function action(a) {
  if (a === "pin") {
    if (V.hasPin()) { const r = await pinScreen({ title: "Ton code actuel", cancel: "Annuler", validate: async (p) => { try { await V.unlockPin(p); return null; } catch (e) { return "Ce n'est pas le bon code."; } } }); if (r.cancel) return back(); }
    const p = await choosePin("Nouveau code", "Annuler"); if (p) await V.setPin(p);
  } else if (a === "nopin") {
    const r = await pinScreen({ title: "Retirer le code", sub: "Entre ton code pour confirmer.", cancel: "Annuler", validate: async (p) => { try { await V.unlockPin(p); return null; } catch (e) { return "Ce n'est pas le bon code."; } } });
    if (!r.cancel) { await V.removePin(); }
  } else if (a === "pasauj") { D.invite = aujourdhui(); persist();
  } else if (a === "intro") { await presentation(true);
  } else if (a === "install") { await guideInstall();
  } else if (a === "ville") { await choisirVille(); }
  else if (a === "noville") { D.weather = null; meteoCache = null; persist(); }
  else if (a === "bio") {
    if (V.hasBio()) await V.removeBio(); else if (await V.bioSupported()) await essaiBio();
    else await ask(`${sunHead}<h1>Face ID / empreinte</h1><p>Cet appareil ne le propose pas pour cette appli.</p>`, [{ id: "ok", label: "D'accord" }]);
  } else if (a === "rec") {
    for (;;) {
      const x = await ask(`${sunHead}<h1>Ta clé de récupération</h1><div class="reckey">${D.recovery}</div><p>Garde-la hors de ce téléphone.</p>`, [{ id: "copy", label: "Copier", cls: "ghost" }, { id: "ok", label: "Fermer", link: true }]);
      if (x !== "copy") break;
      try { await navigator.clipboard.writeText(D.recovery); } catch (e) {}
    }
  } else if (a === "export") {
    const blob = await V.exportBackup(), name = `feel-good-sauvegarde-${new Date().toISOString().slice(0, 10)}.fge`;
    if (await shareOrDownload(blob, name)) await V.setSetting("lastBackup", new Date().toISOString());
  } else if (a === "import") { await restauration(false); }
  else if (a === "wipe") {
    const x = await ask(`${sunHead}<h1>Tout effacer ?</h1><p>Toutes tes données de l'appli seront supprimées de ce téléphone, <b>définitivement</b>. Sans sauvegarde, on ne pourra pas les retrouver.</p>`, [{ id: "no", label: "Garder mes données" }, { id: "yes", label: "Oui, tout effacer", link: true, cls: "danger" }]);
    if (x === "yes") { await V.wipe(); location.reload(); return; }
  }
  back();
}
function back() { hideGate(); render(); }

/* ---------- Événements ---------- */
app.addEventListener("click", (e) => {
  const mo = e.target.closest("[data-m]");
  if (mo) { momentScreen(mo.dataset.m); return; }
  const ch = e.target.closest("[data-cat]");
  if (ch) { ideesScreen(ch.dataset.cat); return; }
  const nav = e.target.closest("[data-nav]");
  if (nav) { const n = Number(nav.dataset.nav); jourVu = n === 0 ? aujourdhui() : deplacer(jourVu, n); if (jourVu > deplacer(aujourdhui(), 1)) jourVu = deplacer(aujourdhui(), 1); render(); return; }
  const t = e.target.closest("[data-t]"), d = e.target.closest("[data-d]"), th = e.target.closest("[data-theme-id]"), a = e.target.closest("button[data-a]");
  if (t) { const it = D.items.find((i) => i.id === t.dataset.t); it.done = !it.done; persist(); render(); }
  else if (d) { D.items = D.items.filter((i) => i.id !== d.dataset.d); persist(); render(); }
  else if (th) { setTheme(th.dataset.themeId); render(); }
  else if (a) action(a.dataset.a);
});
app.addEventListener("change", async (e) => { if (e.target.dataset.a === "auto") await V.setSetting("autoLock", e.target.value); });
app.addEventListener("submit", (e) => {
  e.preventDefault();
  const add = e.target.id === "f-add", inp = add ? $("#in-add") : $("#in-mom"), v = inp.value.trim();
  if (v) { if (add) D.items.push({ id: newId(), text: v, done: false, jour: jourVu }); else D.moments.unshift({ id: newId(), text: v, jour: jourVu }); persist(); }
  render(); (add ? $("#in-add") : $("#in-mom")).focus();
});
$("#tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b || !D) return;
  view = b.dataset.view;
  document.querySelectorAll("#tabs button").forEach((x) => x.classList.toggle("on", x === b));
  render(b.dataset.label); window.scrollTo(0, 0);
});

/* ---------- Démarrage ---------- */
(async function boot() {
  if (!window.crypto || !crypto.subtle || !window.indexedDB) {
    show(`${sunHead}<h1>Un instant</h1><p>Cet appareil ou cette adresse ne permet pas le chiffrement. Ouvre l'appli depuis son adresse sécurisée (https).</p>`); return;
  }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {});
    let dejaSw = !!navigator.serviceWorker.controller; // recharge seule quand une nouvelle version prend la main
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (dejaSw) { V.flush().finally(() => location.reload()); } dejaSw = true; });
  }
  if (!(await V.init())) return accueil();
  if (V.hasPin()) return verrou();
  D = await V.openWithoutPin(); ouvrir();
})();
