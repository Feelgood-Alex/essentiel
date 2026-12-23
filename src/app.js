// Feel Good Essentiel : écrans, verrou, sauvegarde. Les données vivent dans le coffre chiffré (vault.js).
const $ = (s) => document.querySelector(s);
const app = $("#app"), gate = $("#gate"), cover = $("#cover");
const V = FGE_VAULT;
const VERSION = "20261223-1728-1fdfcdb1";
let view = "jour", D = null, jourVu = null;
const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const aujourdhui = () => ymd(new Date());
const deplacer = (j, n) => { const [y, m, d] = j.split("-").map(Number); return ymd(new Date(y, m - 1, d + n)); }; // D = données déchiffrées, seulement quand l'appli est ouverte

/* ---------- Thème (non sensible : localStorage) ---------- */
const PHASES = { aube: "#C9D3F0", jour: "#7FBDEB", couchant: "#6B67A6", nuit: "#0C1320" };
const phaseActuelle = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h >= 5 && h < 8.5 ? "aube" : h >= 8.5 && h < 17.5 ? "jour" : h >= 17.5 && h < 20.5 ? "couchant" : "nuit"; };
const SCENES = {
  aube: '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9D3F0"/><stop offset=".55" stop-color="#F6C6BF"/><stop offset="1" stop-color="#FBE0B4"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><circle cx="110" cy="215" r="46" fill="#F4A259" opacity=".95"/><circle cx="110" cy="215" r="80" fill="#F4A259" opacity=".18"/><path d="M0 240q80-40 170-18t230-12v90H0z" fill="#B7A6C9" opacity=".75"/><path d="M0 262q110-34 210-8t190-6v60H0z" fill="#8F86B3" opacity=".8"/>',
  jour: '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FBDEB"/><stop offset=".7" stop-color="#A9D3F0"/><stop offset="1" stop-color="#CBE6F7"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><circle cx="305" cy="78" r="30" fill="#F7C04A"/><circle cx="305" cy="78" r="62" fill="#F7C04A" opacity=".12"/><g fill="#fff" opacity=".9"><ellipse cx="90" cy="95" rx="42" ry="13"/><ellipse cx="120" cy="84" rx="26" ry="12"/><ellipse cx="230" cy="150" rx="34" ry="10"/></g><path d="M0 160q100-26 200-8t200-6v40H0z" fill="#9CC5DE" opacity=".75"/><path d="M0 174q120-20 230-4t170-4v30H0z" fill="#7FA8C6" opacity=".85"/>',
  couchant: '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6B67A6"/><stop offset=".5" stop-color="#E58A7A"/><stop offset="1" stop-color="#F9C27A"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><circle cx="300" cy="212" r="50" fill="#F08A2E"/><circle cx="300" cy="212" r="92" fill="#F9B15B" opacity=".25"/><path d="M0 238q90-34 180-14t220-14v90H0z" fill="#8A5E86" opacity=".8"/><path d="M0 262q120-30 220-6t180-6v60H0z" fill="#5E4A7A" opacity=".9"/>',
  nuit: '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0C1320"/><stop offset=".7" stop-color="#1B2A46"/><stop offset="1" stop-color="#18202C"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><g fill="#EEE9DD"><circle cx="40" cy="50" r="1.4"/><circle cx="95" cy="110" r="1"/><circle cx="150" cy="40" r="1.6"/><circle cx="210" cy="95" r="1"/><circle cx="260" cy="38" r="1.3"/><circle cx="360" cy="140" r="1.1"/><circle cx="330" cy="30" r="1"/><circle cx="60" cy="170" r="1"/><circle cx="190" cy="160" r="1.2"/></g><path d="M312 62a29 29 0 1 0 12 46 23 23 0 0 1-12-46z" fill="#F2E3B0"/><path d="M0 164q110-24 210-6t190-4v40H0z" fill="#232F46"/><path d="M0 176q120-16 230-4t170-4v30H0z" fill="#1B2638"/>'
};
const VB = { aube: "0 110 400 160", jour: "0 20 400 160", couchant: "0 110 400 160", nuit: "0 20 400 160" };
function appliquerCycle() {
  let sc = document.getElementById("scene");
  if (document.body.dataset.theme !== "cycle") { if (sc) sc.remove(); delete document.body.dataset.phase; return; }
  const ph = phaseActuelle(); document.body.dataset.phase = ph;
  if (!sc) { sc = document.createElement("div"); sc.id = "scene"; sc.setAttribute("aria-hidden", "true"); const bd = document.getElementById("bandeau"); bd ? bd.after(sc) : document.body.prepend(sc); }
  if (sc.dataset.ph !== ph) { sc.dataset.ph = ph; sc.innerHTML = `<svg viewBox="${VB[ph]}" preserveAspectRatio="xMidYMax slice">${SCENES[ph]}</svg>`; }
  $("#meta-theme").content = PHASES[ph];
}
function setTheme(id) {
  const t = THEMES.find((x) => x.id === id) || THEMES[0];
  document.body.dataset.theme = t.id; $("#meta-theme").content = t.bg;
  appliquerCycle();
  try { localStorage.setItem("fge-theme", t.id); } catch (e) {}
}
setInterval(appliquerCycle, 300000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) appliquerCycle(); });
try { setTheme(localStorage.getItem("fge-theme") || "aube"); } catch (e) { setTheme("aube"); }

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---------- Icônes : traits fins, une seule famille, couleur du thème ---------- */
const IC = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>',
  spark: '<path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
  pen: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14.5 6.5l3 3"/>',
  sliders: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.1"/>',
  tick: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
  music: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.6"/><rect x="17" y="14" width="4" height="6" rx="1.6"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.2A5 5 0 0 1 21 19.5"/>',
  cloud: '<path d="M7 19a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 17 9.7 4.7 4.7 0 0 1 17 19z"/>',
  partly: '<circle cx="8" cy="8" r="2.6"/><path d="M8 2.6v1.1M2.6 8h1.1M4.2 4.2l.8.8M11.8 4.2L11 5"/><path d="M8.5 20a3.6 3.6 0 0 1-.3-7.2A5 5 0 0 1 17.8 12a4 4 0 0 1 .2 8z"/>',
  rain: '<path d="M7 15a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 17 5.7 4.7 4.7 0 0 1 17 15z"/><path d="M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5"/>',
  snow: '<path d="M7 15a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 17 5.7 4.7 4.7 0 0 1 17 15z"/><path d="M8 19h.01M12 20h.01M16 19h.01"/>',
  fog: '<path d="M4 9h16M6 13h12M4 17h16"/>',
  storm: '<path d="M7 14a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 17 4.7 4.7 0 0 1 17 14z"/><path d="M12 14l-2 3.5h3L11 21"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  go: '<path d="M9 6l6 6-6 6"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.2c-.8.5-1.2 1-1.2 1.9M12 17h.01"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
  home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>',
  book: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/>',
  note: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2.5"/><circle cx="17" cy="16" r="2.5"/>',
  run: '<circle cx="14" cy="5" r="2"/><path d="M12 9l-3 4 3 2-1 5M12 9l4 3 3-1M9 13l-3 1"/>',
  coffee: '<path d="M5 9h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M16 10h2a2 2 0 0 1 0 4h-2M8 3v3M12 3v3"/>',
  star: '<path d="M12 4l2.4 5 5.4.7-4 3.7 1 5.4L12 16l-4.8 2.8 1-5.4-4-3.7 5.4-.7z"/>',
  leaf: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14z"/><path d="M5 19c3-5 6-7 10-9"/>',
  camera: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  gift: '<rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M3 10h18V7H3zM12 7v13M12 7C9 7 8 3.5 10 3.5S12 7 12 7zM12 7c3 0 4-3.5 2-3.5S12 7 12 7z"/>',
  paw: '<circle cx="7" cy="10" r="1.6"/><circle cx="11" cy="6.5" r="1.6"/><circle cx="15.5" cy="7" r="1.6"/><circle cx="18" cy="11" r="1.6"/><path d="M8 17c0-3 2-5 4-5s5 2.500 4 5c-.8 2-3 1.500-4 1.500S8 19 8 17z"/>',
  plane: '<path d="M3 13l18-8-6 15-3-6z"/><path d="M12 14l-1 5"/>',
  flower: '<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8C10 8 10 4 12 4s2 4 0 5.8M12 14.2c2 1.8 2 5.8 0 5.8s-2-4 0-5.8M9.8 12C8 10 4 10 4 12s4 2 5.8 0M14.2 12c1.8-2 5.8-2 5.8 0s-4 2-5.8 0z"/>',
  briefcase: '<rect x="4" y="8" width="16" height="11" rx="2"/><path d="M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M4 13h16"/>',
  image: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M5 18l5-5 4 4 2-2 3 3"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  stop: '<rect x="7" y="7" width="10" height="10" rx="2"/>',
  wall: '<rect x="4" y="4" width="7" height="9" rx="1.5"/><rect x="13" y="4" width="7" height="5" rx="1.5"/><rect x="13" y="11" width="7" height="9" rx="1.5"/><rect x="4" y="15" width="7" height="5" rx="1.5"/>',
  tag: '<path d="M4 12V5a1 1 0 0 1 1-1h7l8 8-8 8z"/><circle cx="8.5" cy="8.5" r="1.2"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  chevl: '<path d="M15 6l-6 6 6 6"/>',
  wine: '<path d="M7 3h10l-.8 6.5a4.2 4.2 0 0 1-8.4 0zM12 13.7V21M8 21h8M7.4 8h9.2"/>',
  beer: '<path d="M6 7h10v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1zM16 10h2.5a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H16M6 7c0-2 1.6-3 3-3s2 .8 3 .8S14 4 16 4v3M10 11v5"/>',
  bottle: '<path d="M10 2.5h4V6l2 3.2V20a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 20V9.2L10 6zM8 13.5h8"/>',
  cigarette: '<path d="M3 15.5h13.5v4H3zM16.5 15.5v4M19.5 15.5v4M18 12.5c-1.6-1.4 1.6-2.4 0-4.2M21 12.5c-1.6-1.4 1.6-2.4 0-4.2"/>',
  cannabis: '<path d="M12 22v-8M12 14c-1.5-3-1.5-8 0-12 1.5 4 1.5 9 0 12zM12 15c-3.5.3-6.8-1.3-9-5 3.8-.5 7 1.2 9 5zM12 15c3.5.3 6.8-1.3 9-5-3.8-.5-7 1.2-9 5zM12 18c-2.5.5-5-.2-7.5-2.5 2.8-1 5.5-.5 7.5 2.5zM12 18c2.5.5 5-.2 7.5-2.5-2.8-1-5.5-.5-7.5 2.5z"/>',
  needle: '<path d="M4 20l5-5M13.5 5.5l5 5M11 8l5 5-6 6-5-5zM16 3l5 5M14.5 4.5l5 5"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01"/>',
  gamepad: '<path d="M6.5 7.5h11a4.5 4.5 0 0 1 4.4 5.4l-.6 3a2.8 2.8 0 0 1-4.7 1.5L15 15.5H9l-1.6 1.9a2.8 2.8 0 0 1-4.7-1.5l-.6-3a4.5 4.5 0 0 1 4.4-5.4zM8 10.5v3M6.5 12h3M16 11.5h.01M18 13.5h.01"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  drop: '<path d="M12 3s6.2 6.4 6.2 11a6.2 6.2 0 0 1-12.4 0C5.8 9.4 12 3 12 3z"/>',
  flame: '<path d="M12 22c3.9 0 7-2.9 7-6.8 0-3-1.8-5-3-7-1 1.8-2 2.8-3.2 2.8C12.8 6.5 11 4.5 9 2.5c0 4.2-4 6.2-4 12.2C5 19 8.1 22 12 22z"/>',
  lips: '<path d="M2.8 12.2c2.8-3.8 5.8-4.4 9.2-2.2 3.4-2.2 6.4-1.6 9.2 2.2-2.6 4.6-5.7 6.3-9.2 6.3s-6.6-1.7-9.2-6.3zM2.8 12.2h18.4"/>',
  bed: '<path d="M3 19V5.5M3 15h18v4M21 15v-2.5a3 3 0 0 0-3-3h-7.5V15M7 12.8a1.8 1.8 0 1 0 0-.01"/>',
  shield: '<path d="M12 3l8 3v5.8c0 4.8-3.4 8-8 9.2-4.6-1.2-8-4.4-8-9.2V6zM12 15.5s-3-1.8-3-4a1.7 1.7 0 0 1 3-1.1 1.7 1.7 0 0 1 3 1.1c0 2.2-3 4-3 4z"/>',
  cross: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  hand: '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4a1.5 1.5 0 0 1 3 0v6M14 10V5.5a1.5 1.5 0 0 1 3 0V13c0 4-2 7-6 7-3 0-4.5-1.5-6-4l-1.5-2.5a1.5 1.5 0 0 1 2.4-1.7L8 14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  body: '<circle cx="12" cy="5" r="2.2"/><path d="M12 8v6M7 10l5 1 5-1M9 21l3-7 3 7"/>',
  pulse: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  dumbbell: '<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/>',
  pill: '<rect x="3" y="9" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="M9.6 8.8l5.2 6.2"/>',
  euro: '<path d="M17 7a6 6 0 1 0 0 10M5 10h8M5 14h8"/>',
  car: '<path d="M5 16v-5l2-5h10l2 5v5zM5 16v2M19 16v2M5 12h14"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M6 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7"/>'
};
const ico = (n, z = 22, w = 1.7) => `<svg class="i" viewBox="0 0 24 24" width="${z}" height="${z}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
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
    ? e1 + `<div class="choice"><b>2.</b> Touche le bouton Partager <span class="shareico">${ico("share", 18)}</span> en haut ou en bas de l'écran.</div><div class="choice"><b>3.</b> Touche <b>« Afficher plus »</b> (ou <b>« Plus »</b>) dans la liste des actions : <b>« Sur l'écran d'accueil »</b> s'y cache.</div><div class="choice"><b>4.</b> Touche <b>Ajouter</b>. Puis ouvre l'appli depuis son icône.</div>`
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
  { t: "Comment ça marche", h: `<p><b>Mon jour</b> : note ce que tu veux, coche quand c'est fait. Ce qui est fait s'affiche d'abord. Rien n'est obligatoire.</p><p>Avec les flèches ‹ › tu retrouves les jours passés. Un « Resté en idée » n'est jamais un échec.</p><p>Autour : les <b>moments qui comptent</b> et le <b>Mur</b> de souvenirs, le <b>Bilan</b> d'une semaine ou d'un mois, le <b>Journal</b>, une liste <b>En attente</b> pour ce qui n'a pas encore de jour, et des <b>piliers</b> que tu crées toi-même.</p>` },
  { t: "Rubriques facultatives et vie privée", h: `<p>Deux volets plus privés, <b>addiction</b> et <b>sexualité</b>, existent dans Réglages, <b>seulement si tu veux les afficher</b>. Ils sont désactivés au départ et jamais sur l'écran d'accueil. Tu y choisis tes propres symboles, sans score ni notification.</p><p>Tout reste <b>chiffré sur ton téléphone</b>, avec un code si tu le souhaites. Rien n'est envoyé ailleurs sans que tu le décides.</p>` }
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
  const key = await textScreen({ title: "Ta clé de récupération", sub: "La clé qui va avec ce fichier (celle du compte qui l'a créé), par groupes de 5 signes. Ce n'est pas forcément celle de cette appli.", placeholder: "XXXXX-XXXXX-XXXXX-XXXXX-XXXXX", button: "Ouvrir la sauvegarde", cancel: "Annuler",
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
function ouvrir() { view = "jour"; jourVu = aujourdhui(); syncPiliers(); migrerCats(); reporterNonFaits(); nettoyerAttente(); document.querySelectorAll("#tabs button").forEach((x, i) => x.classList.toggle("on", i === 0)); render(); }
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
const WMO = (c, jour) => c === 0 ? [jour ? "sun" : "moon", "Dégagé"] : c <= 2 ? [jour ? "partly" : "cloud", "Peu nuageux"] : c === 3 ? ["cloud", "Couvert"] : c <= 48 ? ["fog", "Brouillard"] : c <= 57 ? ["rain", "Bruine"] : c <= 67 ? ["rain", "Pluie"] : c <= 77 ? ["snow", "Neige"] : c <= 82 ? ["rain", "Averses"] : c <= 86 ? ["snow", "Averses de neige"] : ["storm", "Orage"];
let meteoCache = null;
function meteoHtml(m) { return m ? `${ico(m.icone, 18)}<span>${m.temp}°</span>` : ""; }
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
  { id: "objectifs", nom: "Objectifs", sous: "Un petit pas vers ce qui compte", ic: "target", mots: ["objectif", "projet", "apprendre", "étape", "planifier", "économiser", "candidature", "formation", "but "], idees: [] },
  { id: "missions", nom: "Missions", sous: "Ce qu'il y a à faire", ic: "tick", mots: ["réparer", "ranger", "ménage", "lessive", "courses", "mail", "appeler", "rendez", "payer", "paiement", "facture", "douche", "poubelle", "repas", "cuisiner", "nettoyer", "administratif", "dossier", "rdv", "vaisselle", "linge"], idees: [] },
  { id: "plaisir", nom: "Plaisir", sous: "Ce qui fait du bien", ic: "music", mots: ["lire", "lecture", "musique", "sport", "marcher", "marche", "courir", "film", "série", "bain", "café", "jouer", "guitare", "piano", "dessin", "jardin", "yoga", "méditer", "sieste", "balade", "jeu", "mer", "plage", "océan", "nature", "forêt", "montagne", "cinéma", "spectacle", "concert"], idees: [] },
  { id: "societe", nom: "Société", sous: "Les gens qui comptent", ic: "users", mots: ["ami", "amis", "famille", "enfant", "fille", "fils", "parent", "maman", "papa", "voisin", "inviter", "sortie", "dîner", "apéro", "écrire à", "visite", "frère", "soeur", "sœur", "copain", "pote"], idees: [] }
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
const CATS_BASE = CATS.map((c) => ({ id: c.id, nom: c.nom, sous: c.sous, ic: c.ic, mots: [...c.mots] }));
function syncPiliers() { const src = D && D.piliers && D.piliers.length ? D.piliers : CATS_BASE; CATS.length = 0; src.forEach((c) => CATS.push(c)); }
function piliersEdit() { if (!D.piliers) D.piliers = CATS_BASE.map((c) => ({ ...c, mots: [...c.mots] })); return D.piliers; }
const catDe = (id) => CATS.find((c) => c.id === id);
const chips = () => `<div class="piliers">${CATS.map((c) => `<button class="pilier" data-cat="${c.id}" data-p="${c.id}"><span class="ico">${ico(c.ic, 22)}</span><b>${esc(c.nom)}</b>${c.sous ? `<small>${esc(c.sous)}</small>` : ""}</button>`).join("")}<button class="pilier" data-att="1" data-p="attente"><span class="ico">${ico("clock", 22)}</span><b>En attente</b><small>${attList().length ? attList().length + " en réserve" : "Pour plus tard"}</small></button></div>`;

function classer(t) {
  const n = t.toLowerCase().trim(); D.appris = D.appris || {};
  if (D.appris[n] && catDe(D.appris[n])) return D.appris[n];
  for (const c of CATS) {
    const jetons = c.nom.toLowerCase().split(/[\s'’-]+/).filter((w) => w.length >= 5);
    if ((c.mots || []).some((m) => n.includes(m)) || jetons.some((m) => n.includes(m))) return c.id;
  }
  return catDe("missions") ? "missions" : CATS[0].id;
}
function actionScreen(id) {
  const it = D.items.find((x) => x.id === id); if (!it) return;
  D.idees = D.idees || {};
  const E = { text: it.text, cat: it.cat || classer(it.text), jour: it.jour || aujourdhui(), tags: [...(it.tags || [])], rec: Object.values(D.idees).some((l) => l.includes(it.text)) };
  const sync = () => { if ($("#ac-tx")) { E.text = $("#ac-tx").value; E.jour = $("#ac-jour").value || E.jour; } };
  const rend = () => {
    sync();
    show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>Modifier l'action</h1>
      <input class="field" id="ac-tx" value="${esc(E.text)}" autocomplete="off" style="margin-top:0">
      <h2>Pilier</h2><div class="ptabs wrap">${CATS.map((x) => `<button class="${x.id === E.cat ? "on" : ""}" data-pc="${x.id}">${ico(x.ic, 16)} ${esc(x.nom)}</button>`).join("")}<button data-pnew="1">${ico("plus", 16)} Nouveau</button></div>
      <h2>Quel jour ?</h2><input class="field" id="ac-jour" type="date" value="${E.jour}" style="margin-top:0">
      <h2>Cette action…</h2><div class="ptabs wrap"><button class="${!E.rec ? "on" : ""}" data-r="0">Une seule fois</button><button class="${E.rec ? "on" : ""}" data-r="1">Revient souvent</button></div>
      <h2>Étiquettes</h2>${pickerTags(E.tags)}
      <div class="grow" style="min-height:20px"></div><button class="btn" id="ac-ok">Enregistrer</button>${it.done ? "" : `<button class="link" id="ac-att">Mettre en attente</button>`}<button class="link" id="ac-del" style="color:#C0563B">Supprimer cette action</button>`);
    if ($("#ac-att")) $("#ac-att").onclick = () => { sync(); attList().push({ id: it.id, text: E.text.trim() || it.text, cat: E.cat, tags: E.tags, t: Date.now() }); D.items = D.items.filter((x) => x.id !== it.id); persist(); back(); };
    $("#b-back").onclick = back;
    gate.querySelectorAll("[data-pc]").forEach((b) => (b.onclick = () => { E.cat = b.dataset.pc; rend(); }));
    gate.querySelector("[data-pnew]").onclick = () => { sync(); pilierForm(null, (nid) => { if (nid) E.cat = nid; rend(); }); };
    gate.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => { E.rec = b.dataset.r === "1"; rend(); }));
    bindTags(E.tags, rend, () => { sync(); etiquetteForm(null, (nid) => { if (nid) E.tags.push(nid); rend(); }); });
    $("#ac-ok").onclick = () => {
      sync(); const v = E.text.trim(); if (!v) { $("#ac-tx").focus(); return; }
      for (const k of Object.keys(D.idees)) D.idees[k] = D.idees[k].filter((t) => t !== it.text && t !== v);
      if (E.rec) (D.idees[E.cat] = D.idees[E.cat] || []).push(v);
      D.appris = D.appris || {}; D.appris[v.toLowerCase()] = E.cat;
      Object.assign(it, { text: v, cat: E.cat, jour: E.jour, tags: E.tags });
      persist(); back();
    };
    $("#ac-del").onclick = () => { D.items = D.items.filter((x) => x.id !== id); persist(); back(); };
  };
  rend();
}
const PICTOS_PIL = ["target", "tick", "music", "users", "body", "pulse", "dumbbell", "pill", "euro", "car", "home", "book", "heart", "run", "coffee", "star", "leaf", "camera", "gift", "paw", "plane", "flower", "briefcase", "smile", "sun", "moon", "spark", "note"];
function pilierForm(id, retour) {
  const ex = id ? catDe(id) : null; let ic = ex ? ex.ic : "star";
  const rend = () => {
    const nom = $("#pi-nom") ? $("#pi-nom").value : ex ? ex.nom : "", sous = $("#pi-sous") ? $("#pi-sous").value : ex ? ex.sous || "" : "";
    show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>${ex ? "Modifier le pilier" : "Nouveau pilier"}</h1>
      <input class="field" id="pi-nom" maxlength="30" placeholder="Son nom (ex. Rééducation de l'épaule)" value="${esc(nom)}" autocomplete="off" style="margin-top:6px">
      <input class="field" id="pi-sous" maxlength="40" placeholder="Une phrase courte (facultatif)" value="${esc(sous)}" autocomplete="off">
      <h2>Son picto</h2><div class="pictos">${[...new Set([ic, ...PICTOS_PIL])].map((p) => `<button class="${p === ic ? "on" : ""}" data-pi="${p}" aria-label="${p}">${ico(p, 24)}</button>`).join("")}</div>
      <p class="note">Les actions dont le texte contient un mot du nom seront rangées ici automatiquement.</p>
      <div class="grow"></div><button class="btn" id="pi-ok">${ex ? "Enregistrer" : "Créer"}</button>${ex && CATS.length > 1 ? `<button class="link" id="pi-del" style="color:#C0563B">Supprimer ce pilier</button>` : ""}`);
    $("#b-back").onclick = () => retour();
    gate.querySelectorAll("[data-pi]").forEach((b) => (b.onclick = () => { ic = b.dataset.pi; rend(); }));
    $("#pi-ok").onclick = () => {
      const v = $("#pi-nom").value.trim(); if (!v) { $("#pi-nom").focus(); return; }
      const l = piliersEdit(), sousV = $("#pi-sous").value.trim();
      let nid = id;
      if (ex) { const c = l.find((x) => x.id === id); c.nom = v; c.ic = ic; c.sous = sousV; } else { nid = newId(); l.push({ id: nid, nom: v, sous: sousV, ic, mots: [] }); }
      persist(); syncPiliers(); retour(ex ? undefined : nid);
    };
    if ($("#pi-del")) $("#pi-del").onclick = () => {
      const n = D.items.filter((i) => i.cat === id).length;
      show(`<div class="sun"></div><h1>Supprimer « ${esc(ex.nom)} » ?</h1><p>${n ? `Tes ${n} action${n > 1 ? "s" : ""} dans ce pilier ${n > 1 ? "sont conservées" : "est conservée"} : ${n > 1 ? "elles passeront" : "elle passera"} dans « Autres ». ` : ""}Les actions habituelles de ce pilier seront retirées de sa liste.</p><div class="grow"></div><button class="btn danger-btn" id="d-yes">Oui, supprimer</button><button class="link" id="d-no">Garder</button>`);
      $("#d-no").onclick = rend;
      $("#d-yes").onclick = () => {
        D.piliers = piliersEdit().filter((x) => x.id !== id);
        D.items.forEach((i) => { if (i.cat === id) delete i.cat; });
        if (D.idees) delete D.idees[id];
        if (D.appris) for (const k of Object.keys(D.appris)) if (D.appris[k] === id) delete D.appris[k];
        persist(); syncPiliers(); retour();
      };
    };
  };
  rend();
}
function piliersScreen() {
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>Mes piliers</h1>
    <p>Ajoute les tiens (par exemple « Rééducation de l'épaule »), renomme-les ou change leur picto. Tes actions déjà faites ne bougent pas.</p>
    <div class="card">${CATS.map((c) => `<button class="setrow" data-pe="${c.id}"><span style="display:flex;gap:10px;align-items:center">${ico(c.ic, 20)}${esc(c.nom)}</span><span>Modifier</span></button>`).join("")}</div>
    <div class="grow"></div><button class="btn" id="pe-new">Nouveau pilier</button>`);
  $("#b-back").onclick = back;
  gate.querySelectorAll("[data-pe]").forEach((b) => (b.onclick = () => pilierForm(b.dataset.pe, () => piliersScreen())));
  $("#pe-new").onclick = () => pilierForm(null, () => piliersScreen());
}
/* ---------- Espace discret (suivi personnel) ---------- */
const ICONS_ADD = ["wine", "beer", "bottle", "cigarette", "cannabis", "pill", "needle", "dice", "gamepad", "phone", "coffee", "drop", "leaf", "moon", "star", "heart"];
const ICONS_SEX = ["heart", "flame", "lips", "bed", "shield", "drop", "cross", "users", "smile", "flower", "moon", "star"];
const espIcons = () => (espK === "esp" ? ICONS_ADD : ICONS_SEX);
const ESP_ICONS = ICONS_ADD;
let espK = "esp";
const espD = () => (D[espK] = D[espK] || { on: false, nom: espK === "esp" ? "Addiction" : "Sexualité", ic: "leaf", symboles: [], jours: {}, tests: [] });
const espNom = (k) => (k === "esp" ? "Addiction" : "Sexualité");
const espOn = (k) => !!(D[k] && D[k].on);
function espaceReglages() {
  return `<h2>Volets facultatifs</h2><div class="card">${["esp", "sex"].map((k) => `<button class="setrow" data-a="vtog:${k}"><span style="display:flex;gap:10px;align-items:center">${ico(k === "esp" ? "wine" : "flame", 20)}Afficher le volet ${espNom(k).toLowerCase()}</span><span>${espOn(k) ? "Oui" : "Non"}</span></button>${espOn(k) ? `<button class="setrow" data-a="vopen:${k}"><span>${espNom(k)}</span><span>Ouvrir</span></button>` : ""}`).join("")}</div>`;
}
function espaceHome() {
  const E = espD();
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>${espNom(espK)}</h1>
    <p>Rien n'est jugé ici. C'est pour toi.</p>
    <div class="card">
      <button class="setrow" data-es="suivi"><span>Suivi du jour<br><small>Tes symboles, jour par jour</small></span><span>›</span></button>
      <button class="setrow" data-es="hist"><span>${espK === "sex" ? "Mes moments<br><small>Mois par mois, sans courbe ni score</small>" : "Vue d'ensemble<br><small>Semaine ou mois, sans score</small>"}</span><span>›</span></button>
      <button class="setrow" data-es="opts"><span>Options<br><small>${espK === "esp" ? "Page principale, quantités, objectif" : "Afficher sur la page principale"}</small></span><span>›</span></button>
      <button class="setrow" data-es="aide"><span>Repères et aide<br><small>Repères officiels, numéros gratuits</small></span><span>›</span></button>
    </div><div class="grow"></div>`);
  $("#b-back").onclick = back;
  gate.querySelector("[data-es=suivi]").onclick = () => espaceSuivi(aujourdhui());
  gate.querySelector("[data-es=hist]").onclick = () => (espK === "sex" ? libidoVue(0) : espaceVue("semaine", 0));
  if (gate.querySelector("[data-es=opts]")) gate.querySelector("[data-es=opts]").onclick = espaceOptions;
  gate.querySelector("[data-es=aide]").onclick = espaceAide;
}
function espaceOptions() {
  const E = espD();
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>Options</h1>
    <div class="card">
      <button class="setrow" id="op-home"><span>Afficher sur la page principale<br><small>${espK === "esp" ? "Sur Mon jour, sous les moments : un + à chaque prise" : "Une rubrique « Ma libido » sur Mon jour, avec un +"}</small></span><span>${E.home ? "Oui" : "Non"}</span></button>
      ${espK === "esp" ? `<button class="setrow" id="op-q"><span>Suivre des quantités<br><small>Un compteur + / − en plus de « oui »</small></span><span>${E.quant ? "Oui" : "Non"}</span></button>
      <button class="setrow" id="op-o"><span>Se fixer un objectif<br><small>${(E.obj || []).length ? (E.obj.length + " objectif" + (E.obj.length > 1 ? "s" : "")) : "Jours sans par semaine, maximum"}</small></span><span>›</span></button>` : ""}
    </div>
    <p class="note">Pas de notification, pas de score. Tu peux tout désactiver quand tu veux.</p><div class="grow"></div>`);
  $("#b-back").onclick = espaceHome;
  $("#op-home").onclick = () => { E.home = !E.home; if (E.home) E.quant = true; persist(); espaceOptions(); };
  if ($("#op-q")) $("#op-q").onclick = () => { E.quant = !E.quant; persist(); espaceOptions(); };
  if ($("#op-o")) $("#op-o").onclick = espaceObjectifs;
  gate.querySelectorAll("[data-ei]").forEach((b) => (b.onclick = () => { E.ic = b.dataset.ei; persist(); espaceOptions(); }));
}
function espaceObjectifs() {
  const E = espD(); E.obj = E.obj || [];
  const nomS = (id) => (E.symboles.find((x) => x.id === id) || { nom: "?" }).nom;
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>Mes objectifs</h1>
    <p>Un repère pour toi, à ton rythme. Pas atteint ? Ce n'est pas un échec, juste une information.</p>
    ${E.obj.length ? `<div class="card">${E.obj.map((o) => `<button class="setrow" data-ob="${o.id}"><span>${esc(nomS(o.sym))}<br><small>${o.sans ? o.sans + " jour" + (o.sans > 1 ? "s" : "") + " sans par semaine" : ""}${o.sans && o.max ? " · " : ""}${o.max ? "au plus " + o.max + " au total" : ""}</small></span><span>Modifier</span></button>`).join("")}</div>` : `<p class="vide">Aucun objectif pour l'instant.</p>`}
    ${E.symboles.length ? "" : `<p class="note">Crée d'abord un symbole dans le suivi du jour.</p>`}
    <div class="grow"></div>${E.symboles.length ? `<button class="btn" id="ob-new">Nouvel objectif</button>` : ""}`);
  $("#b-back").onclick = espaceOptions;
  if ($("#ob-new")) $("#ob-new").onclick = () => espaceObjForm(null);
  gate.querySelectorAll("[data-ob]").forEach((b) => (b.onclick = () => espaceObjForm(b.dataset.ob)));
}
function espaceObjForm(id) {
  const E = espD(), ex = id ? E.obj.find((o) => o.id === id) : null;
  const O = ex ? { ...ex } : { id: newId(), sym: E.symboles[0].id, sans: 3, max: 0 };
  const rend = () => {
    show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>${ex ? "Modifier l'objectif" : "Nouvel objectif"}</h1>
      <h2>Pour quel symbole ?</h2><div class="ptabs wrap">${E.symboles.map((x) => `<button class="${x.id === O.sym ? "on" : ""}" data-os="${x.id}">${ico(x.ic, 16)} ${esc(x.nom)}</button>`).join("")}</div>
      <h2>Jours sans par semaine</h2><div class="ptabs wrap">${[0, 1, 2, 3, 4, 5, 6, 7].map((n) => `<button class="${O.sans === n ? "on" : ""}" data-on="${n}">${n === 0 ? "Aucun" : n}</button>`).join("")}</div>
      ${E.quant ? `<h2>Maximum par semaine (quantité)</h2><div class="ptabs wrap"><button data-om="-">−</button><button style="pointer-events:none">${O.max || "Aucun"}</button><button data-om="+">+</button></div>` : ""}
      <p class="note">Tu peux le changer ou le retirer à tout moment.</p>
      <div class="grow"></div><button class="btn" id="ob-ok">Enregistrer</button>${ex ? `<button class="link" id="ob-del" style="color:#C0563B">Retirer cet objectif</button>` : ""}`);
    $("#b-back").onclick = espaceObjectifs;
    gate.querySelectorAll("[data-os]").forEach((b) => (b.onclick = () => { O.sym = b.dataset.os; rend(); }));
    gate.querySelectorAll("[data-on]").forEach((b) => (b.onclick = () => { O.sans = +b.dataset.on; rend(); }));
    gate.querySelectorAll("[data-om]").forEach((b) => (b.onclick = () => { O.max = Math.max(0, O.max + (b.dataset.om === "+" ? 1 : -1)); rend(); }));
    $("#ob-ok").onclick = () => { if (ex) Object.assign(ex, O); else E.obj.push(O); persist(); espaceObjectifs(); };
    if ($("#ob-del")) $("#ob-del").onclick = () => { E.obj = E.obj.filter((o) => o.id !== id); persist(); espaceObjectifs(); };
  };
  rend();
}
function espaceProgres() {
  const E = espD(), obj = E.obj || []; if (!obj.length) return "";
  const auj = aujourdhui(), lun = (new Date().getDay() + 6) % 7, j0 = deplacer(auj, -lun), ecoules = lun + 1;
  const js = Object.keys(E.jours).filter((j) => j >= j0 && j <= auj);
  return `<h2>Objectifs de la semaine</h2><div class="card">${obj.filter((o) => E.symboles.some((x) => x.id === o.sym)).map((o) => {
    const x = E.symboles.find((y) => y.id === o.sym), util = js.filter((j) => E.jours[j].includes(o.sym)).length, sans = ecoules - util;
    const tot = js.reduce((a, j) => a + doseDe(E, j, o.sym), 0);
    const lignes = [];
    if (o.sans) lignes.push(`${sans} jour${sans > 1 ? "s" : ""} sans depuis lundi, visé : ${o.sans}. ${sans >= o.sans ? "C'est atteint." : lun < 6 ? "Il reste du temps." : "Pas cette fois, et ce n'est pas grave."}`);
    if (o.max) lignes.push(`Quantité : ${tot} sur ${o.max} au plus. ${tot <= o.max ? "Tu es dans ton repère." : "Au-dessus du repère, sans jugement."}`);
    return `<div class="row"><span class="label"><span class="ltx" style="display:flex;gap:10px;align-items:center">${ico(x.ic, 18)}${esc(x.nom)}</span><span class="lsub">${lignes.join("<br>")}</span></span></div>`;
  }).join("")}</div>`;
}
const SUGGESTIONS = {
  esp: [["Alcool", "wine"], ["Tabac", "cigarette"], ["Cannabis", "cannabis"], ["Jeux d'argent", "dice"], ["Jeux vidéo", "gamepad"], ["Écrans", "phone"], ["Médicaments", "pill"]],
  sex: [["Câlin", "heart"], ["Baiser", "lips"], ["Caresses", "hand"], ["Masturbation", "flame"], ["Rapport bucal", "star"], ["Faire l'amour", "bed"], ["Avec protection", "shield"]]
};
function espaceSuggestions(retour) {
  const E = espD(), deja = (n) => E.symboles.some((x) => x.nom.toLowerCase() === n.toLowerCase());
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>Suggestions</h1>
    <p>Touche ceux que tu veux suivre. Tu pourras les renommer, changer leur picto ou en créer d'autres.</p>
    <div class="ptabs wrap">${SUGGESTIONS[espK].map(([n, ic]) => `<button class="${deja(n) ? "on" : ""}" data-su="${esc(n)}" ${deja(n) ? "disabled" : ""}>${ico(ic, 16)} ${esc(n)}</button>`).join("")}</div>
    <div class="grow"></div><button class="btn" id="su-ok">Terminé</button>`);
  $("#b-back").onclick = retour; $("#su-ok").onclick = retour;
  gate.querySelectorAll("[data-su]").forEach((b) => (b.onclick = () => { const f = SUGGESTIONS[espK].find((x) => x[0] === b.dataset.su); E.symboles.push({ id: newId(), nom: f[0], ic: f[1] }); persist(); espaceSuggestions(retour); }));
}
function espaceSuivi(jour) {
  const E = espD(), cochés = E.jours[jour] || [];
  const [y, m, d] = jour.split("-").map(Number), lib = new Date(y, m - 1, d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>${lib.charAt(0).toUpperCase() + lib.slice(1)}</h1>
    <div class="datebar"><button id="es-p" aria-label="Jour précédent">‹</button><button class="calchoix" id="es-cal" aria-label="Ouvrir le calendrier">${ico("cal", 20)}<span>Calendrier</span></button><button id="es-n" aria-label="Jour suivant" ${jour >= aujourdhui() ? "disabled" : ""}>›</button></div>
    ${E.symboles.length ? (E.quant && espK === "esp" ? `<p>Pour chaque symbole, le nombre de ce jour. Laisse à 0 si rien.</p><div class="card">${E.symboles.map((x) => { const n = doseDe(E, jour, x.id); return `<div class="row"><span class="label"><span class="ltx" style="display:flex;gap:10px;align-items:center">${ico(x.ic, 18)}${esc(x.nom)}</span></span><span style="display:flex;gap:10px;align-items:center"><button class="link" data-qm="${x.id}" aria-label="Moins">−</button><b>${n}</b><button class="link" data-qp="${x.id}" aria-label="Plus">+</button></span></div>`; }).join("")}</div>` : `<p>Touche ce qui correspond à ce jour.</p><div class="ptabs wrap">${E.symboles.map((x) => `<button class="${cochés.includes(x.id) ? "on" : ""}" data-sy="${x.id}">${ico(x.ic, 16)} ${esc(x.nom)}</button>`).join("")}</div>`) : `<p>Tu n'as pas encore de symbole. Pars des suggestions, ou crée les tiens avec les mots que tu veux.</p>`}
    <button class="link" id="es-sug" style="text-align:left;padding:12px 0 0">${ico("plus", 16)} Voir les suggestions</button>
    <button class="link" id="es-add" style="text-align:left;padding:6px 0 0">${ico("plus", 16)} Créer un symbole à moi</button>
    ${E.symboles.length ? `<button class="link" id="es-gerer" style="text-align:left;padding:6px 0 0">Gérer mes symboles</button>` : ""}<div class="grow"></div>`);
  $("#b-back").onclick = espaceHome;
  $("#es-cal").onclick = () => espaceCal(jour.slice(0, 7), jour);
  $("#es-p").onclick = () => espaceSuivi(deplacer(jour, -1)); $("#es-n").onclick = () => espaceSuivi(deplacer(jour, 1));
  gate.querySelectorAll("[data-sy]").forEach((b) => (b.onclick = () => { const l = (E.jours[jour] = E.jours[jour] || []), i = l.indexOf(b.dataset.sy); i < 0 ? l.push(b.dataset.sy) : l.splice(i, 1); if (E.qte && E.qte[jour]) delete E.qte[jour][b.dataset.sy]; if (!l.length) delete E.jours[jour]; persist(); espaceSuivi(jour); }));
  const qset = (id, d) => { fixerDose(E, jour, id, doseDe(E, jour, id) + d); espaceSuivi(jour); };
  gate.querySelectorAll("[data-qp]").forEach((b) => (b.onclick = () => qset(b.dataset.qp, 1)));
  gate.querySelectorAll("[data-qm]").forEach((b) => (b.onclick = () => qset(b.dataset.qm, -1)));
  $("#es-add").onclick = () => espaceSymbole(null, () => espaceSuivi(jour));
  $("#es-sug").onclick = () => espaceSuggestions(() => espaceSuivi(jour));
  if ($("#es-gerer")) $("#es-gerer").onclick = () => espaceGerer(() => espaceSuivi(jour));
}
function espaceSymbole(id, retour) {
  const E = espD(), ex = id ? E.symboles.find((x) => x.id === id) : null; let ic = ex ? ex.ic : espIcons()[0];
  const rend = () => {
    const nom = $("#sy-nom") ? $("#sy-nom").value : ex ? ex.nom : "";
    show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>${ex ? "Modifier" : "Nouveau symbole"}</h1>
      <input class="field" id="sy-nom" maxlength="30" placeholder="Son nom" value="${esc(nom)}" autocomplete="off">
      <h2>Son picto</h2><div class="pictos">${[...new Set([ic, ...espIcons(), ...PICTOS_PIL])].map((p) => `<button class="${p === ic ? "on" : ""}" data-pi="${p}">${ico(p, 24)}</button>`).join("")}</div>
      <div class="grow"></div><button class="btn" id="sy-ok">${ex ? "Enregistrer" : "Créer"}</button>${ex ? `<button class="link" id="sy-del" style="color:#C0563B">Supprimer ce symbole</button>` : ""}`);
    $("#b-back").onclick = retour;
    gate.querySelectorAll("[data-pi]").forEach((b) => (b.onclick = () => { ic = b.dataset.pi; rend(); }));
    $("#sy-ok").onclick = () => { const v = $("#sy-nom").value.trim(); if (!v) { $("#sy-nom").focus(); return; } if (ex) { ex.nom = v; ex.ic = ic; } else E.symboles.push({ id: newId(), nom: v, ic }); persist(); retour(); };
    if ($("#sy-del")) $("#sy-del").onclick = () => {
      show(`<div class="sun"></div><h1>Supprimer « ${esc(ex.nom)} » ?</h1><p>Ce symbole sera retiré de tous les jours où tu l'avais noté. Cette action est définitive.</p><div class="grow"></div><button class="btn danger-btn" id="d-yes">Oui, supprimer</button><button class="link" id="d-no">Garder</button>`);
      $("#d-no").onclick = rend;
      $("#d-yes").onclick = () => { E.symboles = E.symboles.filter((x) => x.id !== id); for (const j of Object.keys(E.jours)) { E.jours[j] = E.jours[j].filter((x) => x !== id); if (!E.jours[j].length) delete E.jours[j]; } persist(); retour(); };
    };
  };
  rend();
}
function espaceGerer(retour) {
  const E = espD();
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>Mes symboles</h1><div class="card">${E.symboles.map((x) => `<button class="setrow" data-se="${x.id}"><span style="display:flex;gap:10px;align-items:center">${ico(x.ic, 20)}${esc(x.nom)}</span><span>Modifier</span></button>`).join("")}</div><div class="grow"></div>`);
  $("#b-back").onclick = retour;
  gate.querySelectorAll("[data-se]").forEach((b) => (b.onclick = () => espaceSymbole(b.dataset.se, () => espaceGerer(retour))));
}
function espaceCal(mois, jour) {
  const E = espD(), auj = aujourdhui(), [yy, mm] = mois.split("-").map(Number);
  const decal = (new Date(yy, mm - 1, 1).getDay() + 6) % 7, nbj = new Date(yy, mm, 0).getDate();
  const autre = (n) => ymd(new Date(yy, mm - 1 + n, 1)).slice(0, 7);
  const cases = Array(decal).fill("<span></span>");
  for (let d = 1; d <= nbj; d++) {
    const j = `${mois}-${String(d).padStart(2, "0")}`, note = (E.jours[j] || []).length;
    cases.push(`<button class="cj ${j === auj ? "auj" : ""} ${j === jour ? "sel" : ""}" data-cj="${j}" ${j > auj ? "disabled" : ""}><b>${d}</b><i>${note ? `<u class="f"></u>` : ""}</i></button>`);
  }
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>Choisir un jour</h1>
    <div class="datebar"><button id="c-prev" aria-label="Mois précédent">‹</button><p class="date" style="text-align:center;text-transform:capitalize">${new Date(yy, mm - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</p><button id="c-next" aria-label="Mois suivant" ${mois >= auj.slice(0, 7) ? "disabled" : ""}>›</button></div>
    <div class="cgrid cw">${["L", "M", "M", "J", "V", "S", "D"].map((x) => `<span>${x}</span>`).join("")}</div><div class="cgrid">${cases.join("")}</div>
    <p class="note"><u class="lg f"></u> quelque chose est noté</p><div class="grow"></div>`);
  $("#b-back").onclick = () => espaceSuivi(jour);
  $("#c-prev").onclick = () => espaceCal(autre(-1), jour); $("#c-next").onclick = () => espaceCal(autre(1), jour);
  gate.querySelectorAll("[data-cj]").forEach((b) => (b.onclick = () => espaceSuivi(b.dataset.cj)));
}
function espaceVue(mode, dec) {
  const E = espD(), auj = aujourdhui(), sem = mode === "semaine", d = new Date();
  let j0, j1, titre;
  if (sem) { j0 = deplacer(auj, -((d.getDay() + 6) % 7) + dec * 7); j1 = deplacer(j0, 6); const f = (j) => new Date(j + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" }); titre = `${f(j0)} – ${f(j1)}`; }
  else { const t = new Date(d.getFullYear(), d.getMonth() + dec, 1); j0 = ymd(t); j1 = ymd(new Date(t.getFullYear(), t.getMonth() + 1, 0)); titre = cap(t.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })); }
  const jours = []; for (let j = j0; j <= j1; j = deplacer(j, 1)) jours.push(j);
  const notes = Object.keys(E.jours).sort(), dep = [E.debut, notes[0], auj].filter(Boolean).sort()[0];
  const suivis = jours.filter((j) => j >= dep && j <= auj), decal = (new Date(j0 + "T12:00").getDay() + 6) % 7;
  const cartes = E.symboles.map((x) => {
    const avec = suivis.filter((j) => doseDe(E, j, x.id)).length, sans = suivis.length - avec, tot = suivis.reduce((a, j) => a + doseDe(E, j, x.id), 0);
    const cases = jours.map((j) => { const n = doseDe(E, j, x.id), hors = j < dep || j > auj; return `<span class="${n ? "av" : hors ? "hors" : "sn"}" aria-label="${j.slice(8)} : ${n ? "avec" : hors ? "non suivi" : "sans"}">${sem ? (n > 1 ? n : "") : Number(j.slice(8))}</span>`; }).join("");
    return `<div class="card vcarte"><div class="vtete">${ico(x.ic, 20)}<b>${esc(x.nom)}</b>${E.quant && espK === "esp" && tot ? `<small>${tot} prise${tot > 1 ? "s" : ""}</small>` : ""}</div>
      <div class="vnb"><div class="sn"><b>${sans}</b><small>jour${sans > 1 ? "s" : ""} sans</small></div><div class="av"><b>${avec}</b><small>jour${avec > 1 ? "s" : ""} avec</small></div></div>
      <div class="vgrille ${sem ? "sem" : ""}">${["L", "M", "M", "J", "V", "S", "D"].map((l) => `<em>${l}</em>`).join("")}${sem ? "" : "<i></i>".repeat(decal)}${cases}</div></div>`;
  }).join("");
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>Vue d'ensemble</h1>
    <div class="seg"><button class="${sem ? "on" : ""}" data-m="semaine"><span>Semaine</span></button><button class="${sem ? "" : "on"}" data-m="mois"><span>Mois</span></button></div>
    <div class="datebar" style="margin-top:12px"><button id="v-p" aria-label="Période précédente">‹</button><p class="date" style="text-align:center;color:var(--ink);font-weight:500">${titre}</p><button id="v-n" aria-label="Période suivante" ${dec >= 0 ? "disabled" : ""}>›</button></div>
    ${E.symboles.length ? `<p class="vleg"><span class="sn"></span> sans <span class="av"></span> avec</p>${cartes}${espK === "esp" ? espaceProgres() : ""}<p class="note">Seuls les jours écoulés depuis le début du suivi sont comptés. Un jour sans rien de noté compte comme un jour sans.</p>` : `<p class="vide">Aucun symbole pour l'instant.</p>`}<div class="grow"></div>`);
  $("#b-back").onclick = espaceHome;
  gate.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => espaceVue(b.dataset.m, 0)));
  $("#v-p").onclick = () => espaceVue(mode, dec - 1); $("#v-n").onclick = () => espaceVue(mode, dec + 1);
}
const RESSOURCES = [
  ["Alcool Info Service", "Infos, auto-évaluation, chat et écoute (Santé publique France)", "https://www.alcool-info-service.fr"],
  ["Drogues Info Service", "Infos, chat, annuaire des structures près de chez toi", "https://www.drogues-info-service.fr"],
  ["Joueurs Info Service", "Jeux d'argent : écoute, chat, proches aussi", "https://www.joueurs-info-service.fr"],
  ["Tabac Info Service", "Aide à l'arrêt du tabac, suivi par un tabacologue", "https://www.tabac-info-service.fr"],
  ["Alcooliques Anonymes France", "Groupes de parole gratuits, réunions partout en France", "https://www.alcooliques-anonymes.fr"],
  ["Narcotiques Anonymes France", "Groupes d'entraide, environ 200 réunions par semaine dont en ligne", "https://www.narcotiquesanonymes.org"],
  ["Addictions France", "Association : accompagnement, centres de soins, ressources", "https://addictions-france.org"],
  ["sante.fr : aide entre pairs", "Page officielle sur l'entraide et les groupes de pairs", "https://www.sante.fr/node/798469"]
];
function espaceAide() {
  const E = espD();
  if (espK === "sex") {
    show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>Repères et aide</h1>
    <h2>Écoute gratuite</h2><div class="card"><a class="setrow" href="tel:0800081111"><span>Sexualités Info Santé<br><small>0 800 08 11 11 · gratuit, anonyme</small></span><span>Appeler</span></a></div><p class="note">Vérifie le numéro et les horaires sur le site officiel avant de t'y fier.</p><div class="grow"></div>`);
    $("#b-back").onclick = espaceHome; return;
  }
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>Repères et aide</h1>
    <h2>Alcool : repères officiels</h2><p>Santé publique France : au maximum 2 verres par jour, au maximum 10 par semaine, et des jours sans alcool. Ces repères valent pour un adulte en bonne santé. Les risques existent dès le premier verre.</p>
    <h2>Écoute gratuite</h2><div class="card">
      <a class="setrow" href="tel:0980980930"><span>Alcool Info Service<br><small>0 980 980 930 · 8 h à 2 h, 7 j/7, anonyme</small></span><span>Appeler</span></a>
      <a class="setrow" href="tel:0800231313"><span>Drogues Info Service<br><small>0 800 23 13 13 · 8 h à 2 h, 7 j/7, anonyme</small></span><span>Appeler</span></a>
      <a class="setrow" href="tel:3989"><span>Tabac Info Service<br><small>39 89 · 8 h à 20 h, lundi au samedi (appel payant)</small></span><span>Appeler</span></a>
      <a class="setrow" href="tel:0974751313"><span>Joueurs Info Service<br><small>09 74 75 13 13 · 8 h à 2 h, 7 j/7, anonyme</small></span><span>Appeler</span></a>
      <a class="setrow" href="tel:0969394020"><span>Alcooliques Anonymes<br><small>09 69 39 40 20 · permanence, à vérifier sur leur site</small></span><span>Appeler</span></a>
    </div>
    <h2>Sites fiables</h2><div class="card">${RESSOURCES.map(([n, d, u]) => `<a class="setrow" href="${u}" target="_blank" rel="noopener noreferrer"><span>${n}<br><small>${d}</small></span><span>Ouvrir</span></a>`).join("")}</div>
    <h2>Mes liens</h2>${(E.liens || []).length ? `<div class="card">${E.liens.map((l) => `<div class="setrow" style="gap:8px"><a href="${esc(l.u)}" target="_blank" rel="noopener noreferrer" style="flex:1;text-decoration:none;color:inherit">${esc(l.n)}<br><small>${esc(new URL(l.u).hostname.replace(/^www\./, ""))}</small></a><button class="link" data-ld="${l.id}" aria-label="Retirer">${ico("x", 16)}</button></div>`).join("")}</div>` : `<p class="note">Aucun lien à toi pour l'instant.</p>`}
    <div style="display:flex;gap:8px;flex-wrap:wrap"><input class="field" id="ln-n" placeholder="Nom" maxlength="40" style="flex:1 1 100%"><input class="field" id="ln-u" placeholder="https://…" inputmode="url" autocapitalize="off" style="flex:1 1 100%"><button class="btn" id="ln-ok">Ajouter ce lien</button></div>
    <p class="note">Sources : Santé publique France, OFDT, sites des associations. Je n'ai pas pu tout confirmer : vérifie numéros et horaires sur chaque site.</p><div class="grow"></div>`);
  $("#b-back").onclick = espaceHome;
  gate.querySelectorAll("[data-ld]").forEach((b) => (b.onclick = () => { E.liens = E.liens.filter((l) => l.id !== b.dataset.ld); persist(); espaceAide(); }));
  $("#ln-ok").onclick = () => { const n = $("#ln-n").value.trim(); let u = $("#ln-u").value.trim(); if (u && !/^https?:\/\//i.test(u)) u = "https://" + u; try { if (!n || !/^https?:$/.test(new URL(u).protocol)) throw 0; } catch { $("#ln-n").focus(); return; } (E.liens = E.liens || []).push({ id: newId(), n, u }); persist(); espaceAide(); };
}
/* ---------- En attente ---------- */
const attList = () => (D.attente = D.attente || []);
// Une fois par jour : ce qui était prévu avant aujourd'hui et pas fait passe « En attente ». Rien n'est effacé.
function reporterNonFaits() {
  const auj = aujourdhui(); if (!D || D.report === auj) return false;
  const reste = D.items.filter((i) => !i.done && !i.prive && i.jour && i.jour < auj);
  reste.forEach((i) => attList().push({ id: i.id, text: i.text, cat: i.cat || classer(i.text), tags: i.tags || [], t: Date.now(), depuis: i.jour }));
  if (reste.length) { const ids = new Set(reste.map((i) => i.id)); D.items = D.items.filter((i) => !ids.has(i.id)); D.reportN = (D.reportN || 0) + reste.length; }
  D.report = auj; persist(); return reste.length > 0;
}
// Une seule ligne par chose en attente. Les copies (ou les choses faites depuis) sont mises de côté dans D.doublons, pas détruites.
const cleTexte = (t) => (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() || (t || "").trim();
function nettoyerAttente() {
  const L = attList(); if (!L.length) return 0;
  const garde = new Map(), retires = [];
  const fait = {}; D.items.forEach((i) => { const k = cleTexte(i.text), j = i.jour || aujourdhui(); if ((i.done || j >= aujourdhui()) && (!fait[k] || j > fait[k])) fait[k] = j; });
  for (const i of L) {
    const k = cleTexte(i.text);
    if (i.depuis && fait[k] && fait[k] >= i.depuis) { retires.push(i); continue; }
    const g = garde.get(k);
    if (!g) { garde.set(k, i); continue; }
    const tags = [...new Set([...(g.tags || []), ...(i.tags || [])])];
    if ((i.depuis || "") > (g.depuis || "")) { retires.push(g); garde.set(k, i); i.tags = tags; } else { retires.push(i); g.tags = tags; }
  }
  if (!retires.length) return 0;
  D.attente = L.filter((i) => !retires.includes(i));
  D.doublons = [...(D.doublons || []), ...retires];
  if (D.reportN) D.reportN = Math.min(D.reportN, D.attente.length);
  persist(); return retires.length;
}
function attenteScreen() {
  nettoyerAttente();
  if (D.reportN) { delete D.reportN; persist(); }
  const L = attList(), pil = (i) => (catDe(i.cat) ? catDe(i.cat) : null);
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>En attente</h1>
    <p>Ce qui est noté quelque part, sans date, en attendant le bon moment. Rien ne presse.</p>
    <form class="add" id="f-att" style="margin-top:8px"><input id="in-att" placeholder="Ajouter une chose en attente…" autocomplete="off"><button aria-label="Ajouter">${ico("plus", 22, 2)}</button></form>
    ${L.length ? `<div class="card" style="margin-top:14px">${[...L].reverse().map((i) => `<button class="row" data-at="${i.id}" style="width:100%;text-align:left;background:none;border:0;font:inherit;color:inherit"><span class="label"><span class="ltx">${esc(i.text)}</span><span class="lsub">${pil(i) ? esc(pil(i).nom) : ""}${i.depuis ? ` · prévu le ${new Date(i.depuis + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}` : ""}${tagsHtml(i.tags, 12)}</span></span><span style="color:var(--muted)">›</span></button>`).join("")}</div>` : `<p class="vide">Rien en attente pour l'instant. Tout ce que tu notes ici reste à l'abri jusqu'à ce que tu en aies envie.</p>`}<div class="grow"></div>`);
  $("#b-back").onclick = back;
  $("#f-att").onsubmit = (e) => { e.preventDefault(); const v = $("#in-att").value.trim(); if (!v) return; L.push({ id: newId(), text: v, cat: classer(v), tags: [], t: Date.now() }); persist(); attenteScreen(); };
  gate.querySelectorAll("[data-at]").forEach((b) => (b.onclick = () => attenteItem(b.dataset.at)));
}
function attenteItem(id) {
  const L = attList(), it = L.find((x) => x.id === id); if (!it) return attenteScreen();
  const sortir = (jour) => { L.splice(L.indexOf(it), 1); D.items.push({ id: it.id, text: it.text, done: false, jour, cat: it.cat, tags: it.tags || [] }); persist(); back(); };
  let choisir = false;
  const rend = () => {
    const tx = $("#at-tx") ? $("#at-tx").value : it.text;
    show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour à la liste</button><h1>En attente</h1>
      <input class="field" id="at-tx" value="${esc(tx)}" autocomplete="off" style="margin-top:0">
      <h2>Pilier</h2><div class="ptabs wrap">${CATS.map((x) => `<button class="${x.id === it.cat ? "on" : ""}" data-pc="${x.id}">${ico(x.ic, 16)} ${esc(x.nom)}</button>`).join("")}</div>
      <h2>La faire quand ?</h2><div class="ptabs wrap"><button data-q="auj">Aujourd'hui</button><button data-q="dem">Demain</button><button data-q="date" class="${choisir ? "on" : ""}">Choisir une date</button></div>
      ${choisir ? `<input class="field" id="at-jour" type="date" min="${aujourdhui()}" value="${deplacer(aujourdhui(), 2)}" style="margin-top:8px"><button class="btn" id="at-j" style="margin-top:8px">Prévoir pour ce jour</button>` : ""}
      <div class="grow" style="min-height:20px"></div><button class="btn" id="at-ok">Enregistrer</button><button class="link" id="at-del" style="color:#C0563B">Supprimer</button>`);
    $("#b-back").onclick = attenteScreen;
    gate.querySelectorAll("[data-pc]").forEach((b) => (b.onclick = () => { it.text = $("#at-tx").value.trim() || it.text; it.cat = b.dataset.pc; persist(); rend(); }));
    gate.querySelector("[data-q=auj]").onclick = () => { it.text = $("#at-tx").value.trim() || it.text; sortir(aujourdhui()); };
    gate.querySelector("[data-q=dem]").onclick = () => { it.text = $("#at-tx").value.trim() || it.text; sortir(deplacer(aujourdhui(), 1)); };
    gate.querySelector("[data-q=date]").onclick = () => { it.text = $("#at-tx").value.trim() || it.text; choisir = !choisir; rend(); };
    if ($("#at-j")) $("#at-j").onclick = () => { const j = $("#at-jour").value; if (!j) { $("#at-jour").focus(); return; } it.text = $("#at-tx").value.trim() || it.text; sortir(j); };
    $("#at-ok").onclick = () => { it.text = $("#at-tx").value.trim() || it.text; persist(); attenteScreen(); };
    $("#at-del").onclick = () => {
      show(`<div class="sun"></div><h1>Supprimer cette chose ?</h1><p>« ${esc(it.text)} » sera retirée de la liste. Cette action est définitive.</p><div class="grow"></div><button class="btn danger-btn" id="d-yes">Oui, supprimer</button><button class="link" id="d-no">Garder</button>`);
      $("#d-no").onclick = rend; $("#d-yes").onclick = () => { L.splice(L.indexOf(it), 1); persist(); attenteScreen(); };
    };
  };
  rend();
}
/* ---------- Dictée : une ou plusieurs actions d'un coup ---------- */
function decouper(txt) {
  let t = " " + txt.replace(/\s+/g, " ").trim() + " ";
  t = t.replace(/\s+(?:et puis|et ensuite|et aussi|puis|ensuite|après|apres)\s+/gi, "|").replace(/[.;!?\n]+/g, "|").replace(/\s*,\s*/g, "|");
  t = t.replace(/\s+et\s+(?=(?:[a-zéèêàâîôûç]{3,}(?:er|ir|re)|ne pas|ne)\b)/gi, "|");
  return t.split("|").map((x) => x.trim().replace(/^(?:et|puis|ensuite|aussi)\s+/i, "")).filter((x) => x.length > 1).map((x) => x.charAt(0).toUpperCase() + x.slice(1));
}
function dicteeApercu(parts, retour, opts = {}) {
  const lib = opts.att ? "en attente" : (jourVu === aujourdhui()) ? "à ma journée" : "à ce jour";
  const rend = () => {
    show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>${parts.length} action${parts.length > 1 ? "s" : ""}</h1>
      <p>J'ai séparé ce que tu as dit. Corrige un texte, retire une ligne si besoin.</p>
      <div class="dctlist">${parts.map((p, i) => `<div class="dctl"><div class="dctc"><input class="field" data-pt="${i}" value="${esc(p)}" autocomplete="off"><small>${esc((catDe(classer(p)) || { nom: "" }).nom)}</small></div><button class="link" data-px="${i}" aria-label="Retirer">${ico("x", 18)}</button></div>`).join("")}</div>
      <div class="grow" style="min-height:20px"></div><button class="btn" id="dp-ok" ${parts.length ? "" : "disabled"}>Ajouter ${lib}</button>`);
    $("#b-back").onclick = retour;
    gate.querySelectorAll("[data-pt]").forEach((i) => (i.onchange = () => { parts[+i.dataset.pt] = i.value.trim(); rend(); }));
    gate.querySelectorAll("[data-px]").forEach((b) => (b.onclick = () => { gate.querySelectorAll("[data-pt]").forEach((i) => (parts[+i.dataset.pt] = i.value.trim())); parts.splice(+b.dataset.px, 1); if (!parts.length) return retour(); rend(); }));
    $("#dp-ok").onclick = () => {
      gate.querySelectorAll("[data-pt]").forEach((i) => (parts[+i.dataset.pt] = i.value.trim()));
      parts.filter(Boolean).forEach((t) => opts.att ? attList().push({ id: newId(), text: t, cat: classer(t), tags: [...(opts.tags || [])], t: Date.now() }) : D.items.push({ id: newId(), text: t, done: false, jour: jourVu, cat: classer(t), tags: [...(opts.tags || [])] }));
      persist(); back();
    };
  };
  rend();
}
function micDictee(champ, bouton) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { bouton.hidden = true; return; }
  let rec = null;
  bouton.onclick = () => {
    if (rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = "fr-FR"; rec.interimResults = false; rec.continuous = true;
    rec.onresult = (e) => { let t = ""; for (const r of e.results) t += r[0].transcript + " "; champ.value = ((champ.dataset.base || "") + " " + t).trim(); };
    rec.onend = () => { rec = null; bouton.classList.remove("on"); };
    rec.onerror = (e) => { rec = null; bouton.classList.remove("on"); if (e.error === "not-allowed" || e.error === "service-not-allowed") champ.placeholder = "Micro refusé : utilise celui du clavier"; };
    champ.dataset.base = champ.value; bouton.classList.add("on");
    try { rec.start(); } catch { rec = null; bouton.classList.remove("on"); }
  };
}
function ajoutScreen(init) {
  const E = init || { texte: "", cat: null, manuel: false, rec: false, tg: [], att: false };
  const auj = jourVu === aujourdhui();
  const rend = () => {
    if ($("#in-aj")) E.texte = $("#in-aj").value;
    const cat = E.cat || (E.texte.trim() ? classer(E.texte) : CATS[0].id), parts = decouper(E.texte.trim()), n = Math.max(1, parts.length);
    show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>Ajouter une action</h1>
      <form class="add" id="f-aj" style="margin-top:4px"><input id="in-aj" placeholder="Écrire ou dicter une action…" autocomplete="off" value="${esc(E.texte)}"><button type="button" id="mic-aj" aria-label="Dicter">${ico("mic", 22)}</button></form>
      <p class="note" style="margin:6px 2px 0">Tu peux en dire plusieurs d'un coup : « appeler le médecin, acheter du pain et ranger le salon ».</p>
      <h2>Pilier <span class="aut" id="aj-aut" ${E.manuel ? "hidden" : ""}>· choisi pour toi</span></h2>
      <div class="ptabs wrap" id="aj-pil">${CATS.map((x) => `<button class="${x.id === cat ? "on" : ""}" data-pc="${x.id}">${ico(x.ic, 16)} ${esc(x.nom)}</button>`).join("")}<button data-pnew="1">${ico("plus", 16)} Nouveau</button></div>
      <button class="link" id="aj-hab" style="text-align:left;padding:4px 0 0">Mes habitudes de ce pilier</button>
      <h2>Quand ?</h2>
      <div class="ptabs wrap"><button class="${!E.att ? "on" : ""}" data-w="0">${auj ? "Aujourd'hui" : "Ce jour-là"}</button><button class="${E.att ? "on" : ""}" data-w="1">${ico("clock", 16)} En attente</button></div>
      <div id="aj-opts" ${n > 1 ? "hidden" : ""}>
        <h2>Cette action…</h2>
        <div class="ptabs wrap"><button class="${!E.rec ? "on" : ""}" data-r="0">Une seule fois</button><button class="${E.rec ? "on" : ""}" data-r="1">Revient souvent</button></div>
      </div>
      <h2>Étiquettes</h2>${pickerTags(E.tg)}
      <div class="grow" style="min-height:16px"></div><button class="btn" id="aj-ok" ${E.texte.trim() ? "" : "disabled"}>${E.att ? "Mettre en attente" : "Ajouter"}${n > 1 ? " " + n + " actions" : ""}</button>
      <button class="link" id="aj-liste">Ouvrir ma liste « En attente » (${attList().length})</button>`);
    const maj = () => {
      E.texte = $("#in-aj").value; const t = E.texte.trim(), p = decouper(t);
      if (!E.manuel && t) E.cat = classer(t);
      const c = E.cat || CATS[0].id;
      gate.querySelectorAll("[data-pc]").forEach((b) => b.classList.toggle("on", b.dataset.pc === c));
      $("#aj-opts").hidden = p.length > 1; $("#aj-ok").disabled = !t;
      $("#aj-ok").textContent = (E.att ? "Mettre en attente" : "Ajouter") + (p.length > 1 ? " " + p.length + " actions" : "");
    };
    $("#in-aj").addEventListener("input", maj);
    $("#b-back").onclick = back;
    $("#aj-liste").onclick = attenteScreen;
    $("#aj-hab").onclick = () => ideesScreen(E.cat || cat);
    $("#f-aj").onsubmit = (e) => { e.preventDefault(); $("#aj-ok").click(); };
    gate.querySelectorAll("[data-pc]").forEach((b) => (b.onclick = () => { E.cat = b.dataset.pc; E.manuel = true; rend(); }));
    gate.querySelector("[data-pnew]").onclick = () => { E.texte = $("#in-aj").value; pilierForm(null, (nid) => { if (nid) { E.cat = nid; E.manuel = true; } ajoutScreen(E); }); };
    gate.querySelectorAll("[data-w]").forEach((b) => (b.onclick = () => { E.att = b.dataset.w === "1"; rend(); }));
    gate.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => { E.rec = b.dataset.r === "1"; rend(); }));
    bindTags(E.tg, rend, () => etiquetteForm(null, (nid) => { if (nid) E.tg.push(nid); ajoutScreen(E); }));
    micDictee($("#in-aj"), $("#mic-aj"));
    $("#aj-ok").onclick = () => {
      const t = $("#in-aj").value.trim(); if (!t) return; const p = decouper(t);
      if (p.length > 1) { dicteeApercu(p, () => ajoutScreen(E), { tags: E.tg, att: E.att }); return; }
      const c = E.manuel ? E.cat : (E.cat || classer(t));
      if (E.att) attList().push({ id: newId(), text: t, cat: c, tags: [...E.tg], t: Date.now() });
      else D.items.push({ id: newId(), text: t, done: false, jour: jourVu, cat: c, tags: [...E.tg] });
      D.appris = D.appris || {}; D.appris[t.toLowerCase()] = c;
      D.idees = D.idees || {};
      for (const k of Object.keys(D.idees)) D.idees[k] = D.idees[k].filter((x) => x !== t);
      if (E.rec) (D.idees[c] = D.idees[c] || []).push(t);
      persist(); back();
    };
  };
  rend();
}
function saisie(texte, retour, catInit) {
  // Une seule page pour tout : on renvoie vers l'écran d'ajout unifié, texte déjà rempli.
  ajoutScreen({ texte, cat: catInit || null, manuel: !!catInit, rec: false, tg: [], att: false });
}
function ideesScreen(catId) {
  const c = catDe(catId); D.idees = D.idees || {}; D.masquees = D.masquees || {};
  const jr = (i) => (i.jour || aujourdhui()) === jourVu;
  const rend = () => {
    const perso = D.idees[catId] || [], cachees = D.masquees[catId] || [];
    const toutes = perso.map((t) => ({ t, perso: true }));
    const trouve = (t) => D.items.find((i) => jr(i) && i.cat === catId && i.text === t);
    show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button>
      <div class="ptabs">${CATS.map((x) => `<button class="${x.id === catId ? "on" : ""}" data-pc="${x.id}">${ico(x.ic, 16)} ${esc(x.nom)}</button>`).join("")}</div>
      <h1>${esc(c.nom)}</h1><p>${toutes.length ? "Tes actions habituelles. Touche-en une pour l'ajouter à ta journée, touche-la encore pour la retirer. La croix l'enlève de la liste." : "Rien ici pour l'instant. Écris une action ci-dessous : si tu dis qu'elle revient souvent, elle sera reproposée ici."}</p>
      <div class="ideas">${toutes.map((x, k) => `<div class="ideaw"><button class="idea ${trouve(x.t) ? "added" : ""}" data-k="${k}"><span>${ico(trouve(x.t) ? "check" : "plus", 18, 2)}</span> ${esc(x.t)}</button><button class="hide" data-h="${k}" aria-label="Retirer cette idée de la liste" title="Retirer cette idée de la liste">${ico("x", 18)}</button></div>`).join("")}</div>
      ${cachees.length ? `<button class="link" id="b-show" style="text-align:left;padding:0 0 10px">Réafficher les idées retirées (${cachees.length})</button>` : ""}
      <form class="add" id="f-idee"><input id="in-idee" placeholder="Écrire une action…" autocomplete="off"><button aria-label="Ajouter">${ico("plus", 22, 2)}</button></form>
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
    $("#f-idee").onsubmit = (e) => { e.preventDefault(); const v = $("#in-idee").value.trim(); if (v) saisie(v, true, catId); };
    $("#b-ok").onclick = back;
  };
  rend();
}


const ETAPES = [
  { ic: "sun", t: "Ta journée, sur une seule page", p: "Mon jour est ton point de départ. Tu y écris ce que tu veux faire, rien de plus : pas de durée, pas d'énergie à noter. Une seule chose suffit. Le calendrier en haut te laisse revoir ou préparer un autre jour." },
  { ic: "plus", t: "Ajouter une action", p: "Touche « Ajouter une action », puis choisis un pilier ou écris librement. L'appli la range toute seule. Si ce n'est pas le bon pilier, tu le changes en un geste." },
  { ic: "target", t: "Tes piliers, à ta façon", p: "Objectifs, Missions, Plaisir, Société au départ, mais ils sont à toi : dans Réglages > Mes piliers, tu en crées (par exemple « Rééducation de l'épaule »), tu renommes, tu changes le picto." },
  { ic: "clock", t: "En attente", p: "Ce qui était prévu et pas fait passe tout seul « En attente » le lendemain : rien ne se perd. Tu peux aussi y noter une chose sans date, puis la placer aujourd'hui, demain ou plus tard, ou la supprimer." },
  { ic: "check", t: "Cocher, ou laisser tomber", p: "Coche quand c'est fait. Une action qui ne te parle plus ? Retire-la avec la croix, sans culpabiliser. Chaque petit pas compte." },
  { ic: "moon", t: "Préparer demain", p: "Le soir, la carte « Préparer demain » t'invite à poser une ou deux choses pour le lendemain. Ça allège la tête." },
  { ic: "pen", t: "Moments qui comptent et mur", p: "Écris un bon moment puis touche la coche, ou touche « Ajouter une photo, un son ou un fichier » : jusqu'à 4 photos, un son enregistré ou un fichier audio, un lien, des étiquettes. Le Mur les réunit, avec filtres et diaporama." },
  { ic: "moon", t: "Bilan et Journal", p: "Le Bilan montre ta semaine ou ton mois. Avec le volet addiction, un onglet « Addiction » montre tes prises et tes jours sans. Le Journal garde quelques lignes par jour. Aucun score." },
  { ic: "sliders", t: "Thèmes et volets facultatifs", p: "Six thèmes. Dans Réglages, les volets addiction et sexualité, désactivés par défaut. Pour l'addiction, « Options » peut afficher « Mon suivi » sur Mon jour : un + à chaque prise. Côté sexualité, « Ma libido » : noter un moment, et si tu veux, comment c'était." },
  { ic: "lock", t: "Tout reste chez toi", p: "Tes données sont chiffrées sur ton téléphone. Un code (ou Face ID) protège l'ouverture, et la sauvegarde se fait dans Réglages. Garde bien ta clé de récupération." }
];
function visite(i = 0) {
  const e = ETAPES[i], der = i === ETAPES.length - 1;
  show(`<div class="tour-ico">${ico(e.ic, 34, 1.5)}</div><h1 style="text-align:center">${e.t}</h1><p style="text-align:center">${e.p}</p>
    <div class="idots">${ETAPES.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div><div class="grow"></div>
    <button class="btn" id="v-next">${der ? "C'est parti" : "Suivant"}</button>
    ${i ? `<button class="link" id="v-prev">Précédent</button>` : ""}<button class="link" id="v-quit">${der ? "" : "Quitter la visite"}</button>`);
  $("#v-next").onclick = () => (der ? back() : visite(i + 1));
  if (i) $("#v-prev").onclick = () => visite(i - 1);
  $("#v-quit").onclick = back;
}
/* ---------- Étiquettes, souvenirs, mur ---------- */
const PICTOS = ["heart", "smile", "home", "book", "note", "run", "coffee", "star", "leaf", "camera", "gift", "paw", "plane", "flower", "briefcase", "users", "sun", "moon", "spark", "music"];
const tagDe = (id) => (D.tags || []).find((t) => t.id === id);
const tagsHtml = (ids, z = 14) => (ids || []).map(tagDe).filter(Boolean).map((t) => `<span class="tg" title="${esc(t.nom)}">${ico(t.ic, z)}${esc(t.nom)}</span>`).join("");
function etiquetteForm(id, retour) {
  const ex = id ? tagDe(id) : null; let ic = ex ? ex.ic : PICTOS[0];
  const rend = () => {
    const nom = $("#tg-nom") ? $("#tg-nom").value : ex ? ex.nom : "";
    show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>${ex ? "Modifier l'étiquette" : "Nouvelle étiquette"}</h1>
      <input class="field" id="tg-nom" maxlength="24" placeholder="Son nom (ex. Maison, Ma fille…)" value="${esc(nom)}" autocomplete="off">
      <h2>Son picto</h2><div class="pictos">${PICTOS.map((p) => `<button class="${p === ic ? "on" : ""}" data-pi="${p}" aria-label="${p}">${ico(p, 24)}</button>`).join("")}</div>
      <div class="grow"></div><button class="btn" id="tg-ok">${ex ? "Enregistrer" : "Créer"}</button>${ex ? `<button class="link" id="tg-del" style="color:#C0563B">Supprimer cette étiquette</button>` : ""}`);
    $("#b-back").onclick = retour;
    gate.querySelectorAll("[data-pi]").forEach((b) => (b.onclick = () => { ic = b.dataset.pi; rend(); }));
    $("#tg-ok").onclick = () => {
      const v = $("#tg-nom").value.trim(); if (!v) { $("#tg-nom").focus(); return; }
      D.tags = D.tags || [];
      if (ex) { ex.nom = v; ex.ic = ic; } else D.tags.push({ id: newId(), nom: v, ic });
      persist(); retour(ex ? null : D.tags[D.tags.length - 1].id);
    };
    if (ex) $("#tg-del").onclick = () => {
      D.tags = D.tags.filter((t) => t.id !== id);
      D.items.forEach((i) => { if (i.tags) i.tags = i.tags.filter((x) => x !== id); });
      D.moments.forEach((m) => { if (m.tags) m.tags = m.tags.filter((x) => x !== id); });
      persist(); retour();
    };
  };
  rend();
}
function etiquettes() {
  const t = D.tags || [];
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>Mes étiquettes</h1>
    <p>Crée les tiens, avec le picto que tu veux. Tu peux les mettre sur tes actions et tes souvenirs, puis filtrer le mur.</p>
    <div class="card">${t.length ? t.map((x) => `<button class="setrow" data-te="${x.id}"><span style="display:flex;gap:10px;align-items:center">${ico(x.ic, 20)}${esc(x.nom)}</span><span>Modifier</span></button>`).join("") : `<p class="vide">Aucune étiquette pour l'instant.</p>`}</div>
    <div class="grow"></div><button class="btn" id="te-new">Nouvelle étiquette</button>`);
  $("#b-back").onclick = back;
  gate.querySelectorAll("[data-te]").forEach((b) => (b.onclick = () => etiquetteForm(b.dataset.te, () => etiquettes())));
  $("#te-new").onclick = () => etiquetteForm(null, () => etiquettes());
}
function pickerTags(sel, rerender) {
  const t = D.tags || [];
  return `<div class="ptabs wrap">${t.map((x) => `<button class="${sel.includes(x.id) ? "on" : ""}" data-tg="${x.id}">${ico(x.ic, 16)} ${esc(x.nom)}</button>`).join("")}<button data-tgnew="1">${ico("plus", 16)} Nouvelle</button></div>`;
}
function bindTags(sel, rerender, nouvelle) {
  gate.querySelectorAll("[data-tg]").forEach((b) => (b.onclick = () => { const i = sel.indexOf(b.dataset.tg); i < 0 ? sel.push(b.dataset.tg) : sel.splice(i, 1); rerender(); }));
  const n = gate.querySelector("[data-tgnew]"); if (n) n.onclick = () => nouvelle();
}
function reduirePhoto(file) {
  return new Promise((ok, ko) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, 1000 / Math.max(im.width, im.height)), c = document.createElement("canvas");
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL("image/jpeg", 0.72));
    };
    im.onerror = () => { URL.revokeObjectURL(u); ko(new Error("photo")); };
    im.src = u;
  });
}
const lireDataUrl = (blob) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(blob); });
const lienPropre = (v) => { v = (v || "").trim(); if (!v) return ""; if (!/^https?:\/\//i.test(v)) v = "https://" + v; try { const u = new URL(v); return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? u.href : ""; } catch (e) { return ""; } };
let enregistreur = null;
let calMois = null;
function calendrier() {
  const [yy, mm] = (calMois || jourVu.slice(0, 7)).split("-").map(Number);
  const premier = new Date(yy, mm - 1, 1), nbj = new Date(yy, mm, 0).getDate(), decal = (premier.getDay() + 6) % 7;
  const nom = premier.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  const compte = {};
  const add = (j, k) => { if (!j) return; (compte[j] = compte[j] || { f: 0, p: 0, m: 0 })[k]++; };
  D.items.filter((i) => !i.prive).forEach((i) => add(i.jour || aujourdhui(), i.done ? "f" : "p"));
  D.moments.forEach((x) => add(x.jour, "m"));
  const auj = aujourdhui(), cases = [];
  for (let k = 0; k < decal; k++) cases.push(`<span></span>`);
  for (let d = 1; d <= nbj; d++) {
    const j = `${yy}-${String(mm).padStart(2, "0")}-${String(d).padStart(2, "0")}`, c = compte[j] || {};
    cases.push(`<button class="cj ${j === auj ? "auj" : ""} ${j === jourVu ? "sel" : ""}" data-j="${j}" aria-label="${d}"><b>${d}</b><i>${c.f ? `<u class="f"></u>` : ""}${c.p ? `<u class="p"></u>` : ""}${c.m ? `<u class="m"></u>` : ""}</i></button>`);
  }
  const mois = (n) => { const d = new Date(yy, mm - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button>
    <div class="datebar"><button id="c-prev" aria-label="Mois précédent">‹</button><p class="date" style="text-align:center;text-transform:capitalize">${nom}</p><button id="c-next" aria-label="Mois suivant">›</button></div>
    <div class="cgrid cw">${["L", "M", "M", "J", "V", "S", "D"].map((x) => `<span>${x}</span>`).join("")}</div>
    <div class="cgrid">${cases.join("")}</div>
    <p class="note"><u class="lg f"></u> fait &nbsp; <u class="lg p"></u> prévu ou en idée &nbsp; <u class="lg m"></u> un moment</p>
    <p class="note">Touche un jour pour voir ce qui a été fait, ou pour prévoir quelque chose à cette date.</p>
    <div class="grow"></div><button class="btn ghost" id="c-auj">Aujourd'hui</button>`);
  $("#b-back").onclick = () => { calMois = null; back(); };
  $("#c-prev").onclick = () => { calMois = mois(-1); calendrier(); };
  $("#c-next").onclick = () => { calMois = mois(1); calendrier(); };
  $("#c-auj").onclick = () => { jourVu = aujourdhui(); calMois = null; back(); };
  gate.querySelectorAll("[data-j]").forEach((b) => (b.onclick = () => { jourVu = b.dataset.j; calMois = null; back(); }));
}
function visionneuse(photos, debut) {
  const v = document.createElement("div"); v.id = "viewer"; v.setAttribute("role", "dialog"); v.setAttribute("aria-label", "Photos");
  v.innerHTML = `<div class="vtrack">${photos.map((p, k) => `<div class="vslide"><img src="${p}" alt="Photo ${k + 1}"></div>`).join("")}</div>
    <button class="vclose" aria-label="Fermer">${ico("x", 26, 2)}</button>
    ${photos.length > 1 ? `<span class="vcnt"></span><button class="vnav vprev" aria-label="Photo précédente">${ico("chevl", 28, 2)}</button><button class="vnav vnext" aria-label="Photo suivante">${ico("go", 28, 2)}</button>` : ""}`;
  document.body.appendChild(v); document.body.classList.add("viewing");
  const tr = v.querySelector(".vtrack"), cnt = v.querySelector(".vcnt"), idx = () => Math.round(tr.scrollLeft / tr.clientWidth);
  const maj = () => { if (cnt) cnt.textContent = `${idx() + 1} / ${photos.length}`; };
  const fin = () => { window.removeEventListener("resize", recadrer); window.removeEventListener("orientationchange", recadrer); v.remove(); document.body.classList.remove("viewing"); document.removeEventListener("keydown", cle); };
  const aller = (n) => tr.scrollTo({ left: Math.max(0, Math.min(photos.length - 1, n)) * tr.clientWidth, behavior: "smooth" });
  const cle = (e) => { if (e.key === "Escape") fin(); else if (e.key === "ArrowRight") aller(idx() + 1); else if (e.key === "ArrowLeft") aller(idx() - 1); };
  document.addEventListener("keydown", cle);
  v.querySelector(".vclose").onclick = fin;
  const pv = v.querySelector(".vprev"), nx = v.querySelector(".vnext"); if (pv) { pv.onclick = () => aller(idx() - 1); nx.onclick = () => aller(idx() + 1); }
  tr.addEventListener("scroll", maj); tr.querySelectorAll(".vslide").forEach((d) => (d.onclick = (e) => { if (e.target === d) fin(); }));
  let courant = debut;
  tr.addEventListener("scroll", () => { courant = idx(); });
  const recadrer = () => { tr.scrollLeft = courant * tr.clientWidth; };
  window.addEventListener("resize", recadrer); window.addEventListener("orientationchange", recadrer);
  tr.scrollLeft = debut * tr.clientWidth; maj();
}
function momentScreen(id) {
  const ex = id ? D.moments.find((x) => x.id === id) : null; if (id && !ex) return;
  const E = { text: ex ? ex.text : "", photos: ex ? [...(ex.photos || [])] : [], lien: ex ? ex.lien || "" : "", audio: ex ? ex.audio || "" : "", audioNom: ex ? ex.audioNom || "" : "", tags: ex ? [...(ex.tags || [])] : [] };
  let msg = "", rec = false;
  const sync = () => { if ($("#tx-m")) { E.text = $("#tx-m").value; E.lien = $("#li-m").value; } };
  const rend = () => {
    sync();
    show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>${ex ? "Ce moment" : "Nouveau moment"}</h1>
      <textarea class="field" id="tx-m" rows="3" placeholder="Quelques mots…" style="resize:vertical">${esc(E.text)}</textarea>
      <h2>Photos</h2><div class="phgrid">${E.photos.map((p, k) => `<div class="ph"><img src="${p}" alt=""><button data-ph="${k}" aria-label="Retirer la photo">${ico("x", 14)}</button></div>`).join("")}${E.photos.length < 4 ? `<label class="ph add" aria-label="Ajouter une photo">${ico("image", 24)}<input type="file" id="in-ph" accept="image/*" multiple hidden></label>` : ""}</div>
      <h2>Son</h2>${E.audio ? `${E.audioNom ? `<p class="note" style="margin:0 0 6px">${esc(E.audioNom)}</p>` : ""}<audio controls src="${E.audio}" style="width:100%"></audio><button class="link" id="au-del" style="text-align:left;padding:6px 0">Retirer le son</button>` : `${window.MediaRecorder && navigator.mediaDevices ? `<button class="btn ghost" id="au-rec">${ico(rec ? "stop" : "mic", 20)} ${rec ? "Arrêter l'enregistrement" : "Enregistrer un son"}</button>` : ""}<label class="btn ghost filebtn">${ico("note", 20)} Choisir un fichier audio<input type="file" id="in-au" accept="audio/*,.m4a,.mp3,.wav,.aac" hidden></label>`}
      <h2>Lien (musique…)</h2><input class="field" id="li-m" type="url" inputmode="url" placeholder="Colle un lien Spotify, YouTube…" value="${esc(E.lien)}" autocomplete="off" style="margin-top:0">
      <h2>Étiquettes</h2>${pickerTags(E.tags)}
      ${msg ? `<p class="note" style="color:#C0563B">${msg}</p>` : ""}
      <div class="grow" style="min-height:20px"></div><button class="btn" id="m-ok">Enregistrer</button>${ex ? `<button class="link" id="m-del" style="color:#C0563B">Supprimer ce moment</button>` : ""}`);
    $("#b-back").onclick = () => { stopRec(); back(); };
    gate.querySelectorAll("[data-ph]").forEach((b) => (b.onclick = () => { E.photos.splice(Number(b.dataset.ph), 1); rend(); }));
    const inp = $("#in-ph"); if (inp) inp.onchange = async () => {
      sync(); msg = "";
      for (const f of [...inp.files].slice(0, 4 - E.photos.length)) { try { E.photos.push(await reduirePhoto(f)); } catch (e) { msg = "Cette photo n'a pas pu être lue."; } }
      rend();
    };
    if ($("#au-del")) $("#au-del").onclick = () => { E.audio = ""; E.audioNom = ""; rend(); };
    const fa = $("#in-au"); if (fa) fa.onchange = async () => {
      sync(); msg = ""; const f = fa.files[0]; if (!f) return;
      const ext = (f.name.split(".").pop() || "").toLowerCase(), types = { m4a: "audio/mp4", mp3: "audio/mpeg", wav: "audio/wav", aac: "audio/aac" };
      if (!(f.type.startsWith("audio/") || types[ext])) msg = "Ce fichier n'est pas un son.";
      else if (f.size > 8 * 1024 * 1024) msg = "Ce fichier est trop lourd : 8 Mo maximum.";
      else { try { E.audio = await lireDataUrl(f.type.startsWith("audio/") ? f : new Blob([f], { type: types[ext] })); E.audioNom = f.name; } catch { msg = "Ce fichier n'a pas pu être lu."; } }
      rend();
    };
    if ($("#au-rec")) $("#au-rec").onclick = rec ? stopRec : startRec;
    bindTags(E.tags, rend, () => { sync(); etiquetteForm(null, (nid) => { if (nid) E.tags.push(nid); rend(); }); });
    $("#m-ok").onclick = () => {
      sync(); stopRec(); const li = lienPropre(E.lien);
      if (E.lien.trim() && !li) { msg = "Ce lien ne semble pas valide."; rend(); return; }
      if (!E.text.trim() && !E.photos.length && !E.audio && !li) { msg = "Ajoute au moins quelques mots, une photo, un son ou un lien."; rend(); return; }
      const o = ex || { id: newId(), jour: jourVu, t: Date.now() };
      Object.assign(o, { text: E.text.trim(), photos: E.photos, audio: E.audio, audioNom: E.audio ? E.audioNom : "", lien: li, tags: E.tags });
      if (!ex) D.moments.unshift(o);
      persist(); back();
    };
    if (ex) $("#m-del").onclick = () => {
      show(`<div class="sun"></div><h1>Supprimer ce moment ?</h1><p>Le texte, les photos et le son seront supprimés de ton carnet.</p><div class="grow"></div>
        <button class="btn danger-btn" id="d-yes">Oui, supprimer</button><button class="link" id="d-no">Garder</button>`);
      $("#d-yes").onclick = () => { D.moments = D.moments.filter((x) => x.id !== id); persist(); back(); };
      $("#d-no").onclick = () => rend();
    };
  };
  function stopRec() { if (enregistreur && enregistreur.state !== "inactive") enregistreur.stop(); }
  async function startRec() {
    sync(); msg = "";
    try {
      const flux = await navigator.mediaDevices.getUserMedia({ audio: true }), morceaux = [];
      enregistreur = new MediaRecorder(flux, { audioBitsPerSecond: 32000 }); rec = true;
      enregistreur.ondataavailable = (e) => e.data.size && morceaux.push(e.data);
      enregistreur.onstop = async () => {
        flux.getTracks().forEach((t) => t.stop()); rec = false; clearTimeout(arret);
        const url = await lireDataUrl(new Blob(morceaux, { type: enregistreur.mimeType || "audio/mp4" }));
        if (url.length > 2000000) msg = "Cet enregistrement est trop long. 60 secondes maximum."; else E.audio = url;
        if ($("#au-rec") || $("#tx-m")) rend();
      };
      const arret = setTimeout(stopRec, 60000);
      enregistreur.start(); rend();
    } catch (e) { rec = false; msg = "Le micro n'est pas accessible. Autorise-le dans les réglages du téléphone."; rend(); }
  }
  rend();
}
const murF = { tag: null, type: null };
function mur() {
  const tous = D.moments.filter((m) => (m.text || m.photos?.length || m.audio || m.lien));
  const type = (m, t) => t === "photo" ? m.photos?.length : t === "son" ? m.audio : t === "lien" ? m.lien : t === "mot" ? m.text : true;
  const liste = tous.filter((m) => (!murF.tag || (m.tags || []).includes(murF.tag)) && (!murF.type || type(m, murF.type)));
  const TYPES = [["", "Tout", "wall"], ["photo", "Photos", "image"], ["son", "Sons", "mic"], ["lien", "Liens", "link"], ["mot", "Mots", "pen"]];
  const fmt = (j) => { const [y, mo, d] = j.split("-").map(Number); return new Date(y, mo - 1, d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }); };
  const trie = [...liste].sort((a, b) => (b.jour || "").localeCompare(a.jour || "") || (b.t || 0) - (a.t || 0));
  return `<div class="sun"></div><h1>Mon mur</h1><p class="note" style="margin-top:0">Ce qui t'a fait du bien : mots, photos, sons, musiques. Pour te ressourcer.</p>
  ${(D.tags || []).length ? `<div class="flab">Étiquettes</div><div class="tagrow">${(D.tags || []).map((t) => `<button class="${murF.tag === t.id ? "on" : ""}" data-mf="tag" data-v="${t.id}">${ico(t.ic, 16)} ${esc(t.nom)}</button>`).join("")}</div>` : ""}
  <div class="flab">Afficher</div><div class="seg">${TYPES.map(([k, n, i]) => `<button class="${(murF.type || "") === k ? "on" : ""}" data-mf="type" data-v="${k}" aria-label="${n}">${ico(i, 16)}<span>${n}</span></button>`).join("")}</div>
  ${trie.length ? `<div class="mur">${trie.map((m) => `<article class="souv">
    <div class="sd">${fmt(m.jour || aujourdhui())}</div>
    ${m.photos?.length ? `<div class="car"><div class="sp" data-car="${m.id}">${m.photos.map((p, k) => `<img src="${p}" alt="Photo ${k + 1}" data-zoom="${m.id}:${k}" loading="lazy">`).join("")}</div>${m.photos.length > 1 ? `<span class="cnt">1 / ${m.photos.length}</span><div class="dots">${m.photos.map((_, k) => `<i class="${k ? "" : "on"}"></i>`).join("")}</div>` : ""}<button class="fs" data-zoom="${m.id}:0" aria-label="Voir en plein écran">${ico("expand", 18)}</button></div>` : ""}
    ${m.text ? `<p class="st">${esc(m.text)}</p>` : ""}
    ${m.audio ? `<audio controls src="${m.audio}" style="width:100%"></audio>` : ""}
    ${m.lien ? `<a class="sl" href="${esc(m.lien)}" target="_blank" rel="noopener noreferrer">${ico("link", 16)} ${esc(new URL(m.lien).hostname.replace(/^www\./, ""))}</a>` : ""}
    <div class="stg">${tagsHtml(m.tags)}<button class="x" data-m="${m.id}" aria-label="Modifier" style="margin-left:auto">${ico("pen", 16)}</button></div></article>`).join("")}</div>` : `<p class="vide">${tous.length ? "Aucun souvenir ne correspond à ce filtre." : "Ton mur est vide pour l'instant. Ajoute un moment qui t'a fait du bien : il apparaîtra ici."}</p>`}
  <button class="btn" data-a="souvenir" style="margin-top:18px">Ajouter un souvenir</button>`;
}

/* ---------- Bilan et Journal ---------- */
const bil = { mode: "semaine", ref: null, tab: "act" };
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
function bilanSuivi(jours, debut, sem) {
  const E = D.esp, auj = aujourdhui(), ids = E.symboles.map((x) => x.id);
  const total = (j) => ids.reduce((a, id) => a + doseDe(E, j, id), 0);
  const prises = Object.keys(E.jours).filter((j) => j <= auj && total(j) > 0).sort();
  if (!E.debut) { E.debut = Object.keys(E.jours).sort()[0] || auj; persist(); }
  const dep = prises[0] && prises[0] < E.debut ? prises[0] : E.debut;
  const nbJ = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
  const dern = prises[prises.length - 1];
  const serie = dern && dern >= dep ? nbJ(dern, auj) : Math.max(0, nbJ(dep, auj) + 1);
  const suivis = jours.filter((j) => j >= dep && j <= auj), sobres = suivis.filter((j) => !total(j)).length;
  const depuis = Math.max(0, nbJ(dep, auj) + 1), sobresTot = Math.max(0, depuis - prises.filter((j) => j >= dep).length);
  const prec = []; const n = jours.length;
  const d0 = sem ? deplacer(ymd(debut), -7) : ymd(new Date(debut.getFullYear(), debut.getMonth() - 1, 1)), d1 = deplacer(ymd(debut), -1);
  for (let j = d0; j <= d1; j = deplacer(j, 1)) prec.push(j);
  const lignes = E.symboles.map((x) => ({ x, v: jours.map((j) => doseDe(E, j, x.id)), avant: prec.reduce((a, j) => a + doseDe(E, j, x.id), 0) })).filter((l) => l.v.some(Boolean));
  const initiales = ["L", "M", "M", "J", "V", "S", "D"];
  return `<div class="sobre"><b>${serie}</b><span>jour${serie > 1 ? "s" : ""} d'affilée sans consommation</span></div>
  <div class="bstats deux"><div><b>${sobres}</b><small>jour${sobres > 1 ? "s" : ""} sans sur ${suivis.length} sur cette période</small></div><div><b>${sobresTot}</b><small>jour${sobresTot > 1 ? "s" : ""} sans en tout sur ${depuis}</small></div></div>
  ${lignes.length ? lignes.map((l) => { const tot = l.v.reduce((a, b) => a + b, 0), max = Math.max(...l.v); return `<h2 style="display:flex;gap:8px;align-items:center">${ico(l.x.ic, 16)}${esc(l.x.nom)}</h2><div class="card conso"><p>${tot} prise${tot > 1 ? "s" : ""} · période d'avant : ${l.avant}</p><div class="cbars" style="gap:${n > 7 ? 2 : 8}px" role="img" aria-label="${esc(l.x.nom)} : ${tot} prises sur la période">${l.v.map((v, i) => `<span><em>${v && n <= 7 ? v : ""}</em><i style="height:${v ? Math.max(8, Math.round((v / max) * 64)) : 2}px" class="${v ? "" : "zero"}"></i><u>${n <= 7 ? initiales[i] : (i % 7 === 0 ? i + 1 : "")}</u></span>`).join("")}</div>${n > 7 ? `<p class="note" style="margin:6px 0 0">Maximum sur un jour : ${max}</p>` : ""}</div>`; }).join("") : `<p class="vide">Aucune consommation notée sur cette période.</p>`}
  <p class="note" style="margin-top:14px">Un jour sans rien de noté compte comme un jour sans. Suivi depuis le :</p>
  <input class="field" id="deb-suivi" type="date" max="${auj}" value="${dep}" style="margin-top:6px">
  <p class="note" style="text-align:center;margin-top:18px">Chaque jour compte. Une reprise n'efface pas le chemin parcouru.</p>`;
}
function bilanPage() {
  const auj = aujourdhui(); bil.ref = bil.ref || auj;
  const [y, m, d] = bil.ref.split("-").map(Number), sem = bil.mode === "semaine";
  const debut = sem ? new Date(y, m - 1, d - ((new Date(y, m - 1, d).getDay() + 6) % 7)) : new Date(y, m - 1, 1);
  const fin = sem ? new Date(debut.getFullYear(), debut.getMonth(), debut.getDate() + 6) : new Date(y, m, 0);
  const j0 = ymd(debut), j1 = ymd(fin), courant = auj >= j0 && auj <= j1, dans = (j) => j >= j0 && j <= j1;
  const jours = []; for (let t = new Date(debut); t <= fin; t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)) jours.push(ymd(t));
  const faits = D.items.filter((i) => !i.prive && i.done && dans(i.jour || auj));
  const parJour = {}; faits.forEach((i) => { const j = i.jour || auj; parJour[j] = (parJour[j] || 0) + 1; });
  const parCat = {}; faits.forEach((i) => { const c = i.cat && catDe(i.cat) ? i.cat : "autres"; parCat[c] = (parCat[c] || 0) + 1; });
  const parTag = {}; faits.forEach((i) => (i.tags || []).forEach((t) => { if (tagDe(t)) parTag[t] = (parTag[t] || 0) + 1; }));
  const moments = D.moments.filter((x) => dans(x.jour || "")), photos = moments.reduce((a, x) => a + (x.photos ? x.photos.length : 0), 0);
  const ecrits = Object.keys(D.notes || {}).filter((j) => dans(j) && (D.notes[j] || "").trim()).length;
  const actifs = Object.keys(parJour).length, ecoules = jours.filter((j) => j <= auj).length, max = Math.max(1, ...Object.values(parJour));
  bil.p = { j0, j1, titre: "" };
  const n = faits.length, maxC = Math.max(1, ...Object.values(parCat));
  const fr = (dt, o) => dt.toLocaleDateString("fr-FR", o);
  const titre = sem ? `Du ${fr(debut, { day: "numeric", month: debut.getMonth() === fin.getMonth() ? undefined : "long" })} au ${fr(fin, { day: "numeric", month: "long" })}` : cap(fr(debut, { month: "long", year: "numeric" }));
  bil.p.titre = titre;
  const onglets = espOn("esp") ? `<div class="seg" style="margin-top:12px"><button class="${bil.tab !== "esp" ? "on" : ""}" data-bf="tab" data-v="act"><span>Activités</span></button><button class="${bil.tab === "esp" ? "on" : ""}" data-bf="tab" data-v="esp"><span>Addiction</span></button></div>` : "";
  const periode = `<div class="seg" style="margin-top:12px"><button class="${sem ? "on" : ""}" data-bf="mode" data-v="semaine"><span>Semaine</span></button><button class="${!sem ? "on" : ""}" data-bf="mode" data-v="mois"><span>Mois</span></button></div>
  <div class="datebar" style="margin-top:14px"><button data-bf="prec" aria-label="Période précédente">‹</button><p class="date" style="text-align:center;color:var(--ink);font-weight:500">${titre}</p><button data-bf="suiv" aria-label="Période suivante" ${j1 >= auj ? "disabled" : ""}>›</button></div>`;
  if (bil.tab === "esp" && espOn("esp")) return `<h1>Mon bilan</h1>${onglets}${periode}${bilanSuivi(jours, debut, sem)}`;
  const quand = courant ? (sem ? "cette semaine" : "ce mois-ci") : "sur cette période";
  const phrase = n ? `Tu as fait <b>${n}</b> petite${n > 1 ? "s" : ""} chose${n > 1 ? "s" : ""} ${quand}.` : `Aucune action cochée ${quand}, et ce n'est pas grave. Chaque petit pas compte.`;
  const initiales = ["L", "M", "M", "J", "V", "S", "D"];
  return `<h1>Mon bilan</h1>${onglets}${periode}
  <div class="bphrase">${phrase}</div>
  <div class="bstats"><button data-bl="actions"><b>${n}</b><small>action${n > 1 ? "s" : ""} faite${n > 1 ? "s" : ""} sur ${actifs} jour${actifs > 1 ? "s" : ""}</small></button><button data-bl="moments"><b>${moments.length}</b><small>moment${moments.length > 1 ? "s" : ""} qui compte${moments.length > 1 ? "nt" : ""}${photos ? ` · ${photos} photo${photos > 1 ? "s" : ""}` : ""}</small></button><button data-bl="journal"><b>${ecrits}</b><small>jour${ecrits > 1 ? "s" : ""} écrit${ecrits > 1 ? "s" : ""} dans le journal</small></button></div>
  <p class="note" style="margin:8px 2px 0">Touche une case pour revoir la liste.</p>
  ${n ? `<h2>Par pilier</h2><div class="card">${[...CATS.map((c) => [c.id, c.nom, c.ic]), ["autres", "Autres", "spark"]].filter(([id]) => parCat[id]).map(([id, nom, ic]) => `<button class="pbar" data-bl="actions:${id}"><span class="pn">${ico(ic, 18)}${esc(nom)}</span><span class="pt"><i style="width:${Math.round((parCat[id] / maxC) * 100)}%"></i></span><b>${parCat[id]}</b></button>`).join("")}</div>` : ""}
  ${Object.keys(parTag).length ? `<h2>Étiquettes</h2><div class="stg" style="gap:8px">${Object.entries(parTag).sort((a, b) => b[1] - a[1]).map(([t, c]) => `<span class="tg">${ico(tagDe(t).ic, 14)}${esc(tagDe(t).nom)} · ${c}</span>`).join("")}</div>` : ""}
  <p class="note" style="text-align:center;margin-top:22px">Ce bilan est là pour te rappeler ce que tu as déjà fait, pas pour te noter.</p>`;
}
function bilanListe(cle) {
  const [type, cat] = cle.split(":"), { j0, j1, titre } = bil.p, auj = aujourdhui(), dans = (j) => j >= j0 && j <= j1;
  const fmt = (j) => { const [y, m, d] = j.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }); };
  let titreE = "", corps = "";
  if (type === "actions") {
    const faits = D.items.filter((i) => !i.prive && i.done && dans(i.jour || auj) && (!cat || (cat === "autres" ? !(i.cat && catDe(i.cat)) : i.cat === cat)));
    titreE = cat ? (cat === "autres" ? "Autres actions" : esc(catDe(cat) ? catDe(cat).nom : "Pilier")) : "Actions faites";
    const groupes = [...CATS.map((c) => [c.id, c.nom, c.ic]), ["autres", "Autres", "spark"]].map(([id, nom, ic]) => [nom, ic, faits.filter((i) => (i.cat && catDe(i.cat) ? i.cat : "autres") === id)]).filter((g) => g[2].length);
    corps = groupes.length ? groupes.map(([nom, ic, l]) => `${cat ? "" : `<h2 style="display:flex;align-items:center;gap:8px">${ico(ic, 16)}${esc(nom)}</h2>`}<div class="card">${l.sort((a, b) => (b.jour || auj).localeCompare(a.jour || auj)).map((i) => `<div class="row done"><span class="check">${ico("check", 16, 2.4)}</span><span class="label"><span class="ltx">${esc(i.text)}</span><span class="lsub">${fmt(i.jour || auj)}${tagsHtml(i.tags, 12)}</span></span></div>`).join("")}</div>`).join("") : `<p class="vide">Rien ici sur cette période.</p>`;
  } else if (type === "moments") {
    const l = D.moments.filter((x) => dans(x.jour || "")).sort((a, b) => (b.jour || "").localeCompare(a.jour || "") || (b.t || 0) - (a.t || 0));
    titreE = "Moments qui comptent";
    corps = l.length ? l.map((m) => `<article class="souv"><div class="sd">${fmt(m.jour)}</div>${m.photos && m.photos.length ? `<div class="mthr">${m.photos.slice(0, 4).map((p) => `<img src="${p}" alt="">`).join("")}</div>` : ""}${m.text ? `<p class="st">${esc(m.text)}</p>` : ""}${m.audio ? `<audio controls src="${m.audio}" style="width:100%"></audio>` : ""}${m.lien ? `<a class="sl" href="${esc(m.lien)}" target="_blank" rel="noopener noreferrer">${ico("link", 16)} ${esc(new URL(m.lien).hostname.replace(/^www\./, ""))}</a>` : ""}${(m.tags || []).length ? `<div class="stg">${tagsHtml(m.tags)}</div>` : ""}</article>`).join("") : `<p class="vide">Aucun moment sur cette période.</p>`;
  } else {
    const notes = D.notes || {}, js = Object.keys(notes).filter((j) => dans(j) && (notes[j] || "").trim()).sort().reverse();
    titreE = "Mon journal";
    corps = js.length ? js.map((j) => `<button class="jent" data-nj="${j}"><span class="jd">${fmt(j)}</span><span class="jt" style="-webkit-line-clamp:unset;display:block">${esc(notes[j].trim())}</span></button>`).join("") : `<p class="vide">Aucune page écrite sur cette période.</p>`;
  }
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour au bilan</button><h1>${titreE}</h1><p class="note" style="margin-top:0">${titre}</p><div class="jlist" style="gap:12px;display:flex;flex-direction:column">${corps}</div><div class="grow"></div>`);
  $("#b-back").onclick = back;
  gate.querySelectorAll("[data-nj]").forEach((b) => (b.onclick = () => journalScreen(b.dataset.nj)));
}
function journalPage() {
  const auj = aujourdhui(), notes = D.notes || {};
  const liste = Object.keys(notes).filter((j) => (notes[j] || "").trim()).sort().reverse();
  const fmt = (j) => { const [y, m, d] = j.split("-").map(Number); return cap(new Date(y, m - 1, d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })); };
  const aujText = (notes[auj] || "").trim();
  return `<h1>Mon journal</h1><p class="note" style="margin-top:0">Quelques lignes, quand tu en as envie. Rien n'est obligatoire.</p>
  <button class="momprompt" data-jo="${auj}"><b>${aujText ? "Ce que tu as écrit aujourd'hui" : "Comment s'est passée ta journée ?"}</b><small>${aujText ? esc(aujText.slice(0, 90)) + (aujText.length > 90 ? "…" : "") : "Touche ici pour écrire quelques lignes."}</small></button>
  ${liste.filter((j) => j !== auj).length ? `<h2>Les jours précédents</h2><div class="jlist">${liste.filter((j) => j !== auj).map((j) => `<button class="jent" data-jo="${j}"><span class="jd">${fmt(j)}</span><span class="jt">${esc(notes[j].trim())}</span></button>`).join("")}</div>` : `<p class="vide" style="margin-top:18px">Tes pages écrites apparaîtront ici, de la plus récente à la plus ancienne.</p>`}
  <button class="btn" data-jo="pick" style="margin-top:18px">Écrire pour un autre jour</button>`;
}
function journalScreen(jour) {
  D.notes = D.notes || {};
  const existe = !!(D.notes[jour] || "").trim();
  const [y, m, d] = jour.split("-").map(Number), date = cap(new Date(y, m - 1, d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }));
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>${date}</h1>
    <textarea class="field" id="jn-tx" rows="12" placeholder="Qu'est-ce qui s'est passé ? Comment tu te sens ? Ce qui t'a plu, ce qui t'a pesé…" style="resize:vertical;margin-top:6px">${esc(D.notes[jour] || "")}</textarea>
    <p class="note">Tu peux écrire aussi peu que tu veux. Ce texte reste chiffré sur ton téléphone.</p>
    <div class="grow"></div><button class="btn" id="jn-ok">Enregistrer</button>${existe ? `<button class="link" id="jn-del" style="color:#C0563B">Supprimer cette page</button>` : ""}`);
  $("#b-back").onclick = back;
  $("#jn-ok").onclick = () => { const v = $("#jn-tx").value.trim(); if (v) D.notes[jour] = v; else delete D.notes[jour]; persist(); back(); };
  if (existe) $("#jn-del").onclick = () => {
    show(`<div class="sun"></div><h1>Supprimer cette page ?</h1><p>Le texte de ce jour sera supprimé du journal.</p><div class="grow"></div><button class="btn danger-btn" id="d-yes">Oui, supprimer</button><button class="link" id="d-no">Garder</button>`);
    $("#d-yes").onclick = () => { delete D.notes[jour]; persist(); back(); };
    $("#d-no").onclick = () => journalScreen(jour);
  };
}
function choixJourJournal() {
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>Quel jour ?</h1><input class="field" id="jn-date" type="date" value="${aujourdhui()}" max="${aujourdhui()}" style="margin-top:6px"><div class="grow"></div><button class="btn" id="jn-go">Écrire</button>`);
  $("#b-back").onclick = back; $("#jn-go").onclick = () => { const v = $("#jn-date").value; if (v) journalScreen(v); };
}
/* ---------- Pages ---------- */
const bonjour = () => { const h = new Date().getHours(); return h < 5 ? "Douce nuit" : h < 12 ? "Bonjour" : h < 18 ? "Bon après-midi" : "Bonsoir"; };
function ligne(i) {
  const c = i.cat && catDe(i.cat), tg = tagsHtml(i.tags, 12);
  return `<div class="row ${i.done ? "done" : ""}"><button class="check" data-t="${i.id}" aria-label="Fait">${i.done ? ico("check", 16, 2.4) : ""}</button><span class="label" data-e="${i.id}"><span class="ltx">${esc(i.text)}</span>${c || tg ? `<span class="lsub">${c ? `<span class="cat">${ico(c.ic, 13)}${esc(c.nom)}</span>` : ""}${tg}</span>` : ""}</span><button class="x" data-d="${i.id}" aria-label="Retirer">${ico("x", 18)}</button></div>`;
}
const PROMPTS = ["Qu'est-ce qui t'a plu aujourd'hui ?", "Qu'est-ce qui t'a fait vibrer ?", "Un petit bonheur du jour ?", "Qui t'a fait sourire ?"];
const doseDe = (E, j, id) => (E.qte && E.qte[j] && E.qte[j][id]) || ((E.jours[j] || []).includes(id) ? 1 : 0);
function fixerDose(E, j, id, n) {
  n = Math.max(0, n); E.qte = E.qte || {};
  const q = (E.qte[j] = E.qte[j] || {}), l = (E.jours[j] = E.jours[j] || []), i = l.indexOf(id);
  if (n) { q[id] = n; if (i < 0) l.push(id); } else { delete q[id]; if (i >= 0) l.splice(i, 1); }
  if (!l.length) delete E.jours[j]; if (!Object.keys(q).length) delete E.qte[j];
  persist();
}
function suiviCarte(futur) {
  if (futur || !espOn("esp") || !D.esp.home) return "";
  const E = D.esp;
  return `<h2>Mon suivi</h2>${E.symboles.length ? `<div class="card">${E.symboles.map((x) => { const n = doseDe(E, jourVu, x.id); return `<div class="dose"><span class="dn">${ico(x.ic, 20)}${esc(x.nom)}</span>${n ? `<button data-dq="-1:${x.id}" aria-label="Retirer une dose">−</button>` : ""}<b>${n || ""}</b><button class="plus" data-dq="1:${x.id}" aria-label="Ajouter une dose">+</button></div>`; }).join("")}</div>` : ""}
  <button class="link" data-a="suivi-open" style="text-align:left;padding:6px 0 0">${E.symboles.length ? "Modifier ou voir plus" : "Choisir ce que je veux suivre"}</button>`;
}
const RESSENTIS = ["C'était doux", "Ça m'a fait du bien", "Complice", "Intense", "Mitigé"];
function libidoCarte(futur) {
  if (futur || !espOn("sex") || !D.sex.home) return "";
  const E = D.sex, faits = E.symboles.filter((x) => doseDe(E, jourVu, x.id));
  return `<h2>Ma libido</h2>${faits.length ? `<div class="card">${faits.map((x) => { const n = doseDe(E, jourVu, x.id), r = E.res && E.res[jourVu] && E.res[jourVu][x.id]; return `<button class="libl" data-li="${x.id}">${ico(x.ic, 20)}<span><b>${esc(x.nom)}${n > 1 ? " × " + n : ""}</b>${r ? `<small>${esc(r)}</small>` : ""}</span>${ico("pen", 16)}</button>`; }).join("")}</div>` : ""}
  <button class="btn ghost momplus" data-a="libido">${ico("plus", 20, 2)} Noter un moment</button>`;
}
function libidoChoix(jour) {
  espK = "sex"; const E = espD();
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>Un moment à noter ?</h1>
    <p>Seulement si tu en as envie.</p>
    ${E.symboles.length ? `<div class="ptabs wrap">${E.symboles.map((x) => `<button data-lc="${x.id}">${ico(x.ic, 16)} ${esc(x.nom)}</button>`).join("")}</div>` : `<p class="note">Choisis d'abord ce que tu veux pouvoir noter.</p>`}
    <button class="link" id="li-sug" style="text-align:left;padding:14px 0 0">Ajouter d'autres choix</button><div class="grow"></div>`);
  $("#b-back").onclick = back;
  $("#li-sug").onclick = () => espaceSuggestions(() => libidoChoix(jour));
  gate.querySelectorAll("[data-lc]").forEach((b) => (b.onclick = () => { fixerDose(E, jour, b.dataset.lc, doseDe(E, jour, b.dataset.lc) + 1); libidoRessenti(jour, b.dataset.lc); }));
}
function libidoRessenti(jour, id) {
  const E = D.sex, x = E.symboles.find((y) => y.id === id), cur = E.res && E.res[jour] && E.res[jour][id];
  show(`<div class="sun"></div><h1>C'est noté</h1><p>${esc(x.nom)}. Un mot sur ce moment ? Tu peux aussi passer.</p>
    <div class="ptabs wrap" style="justify-content:center">${RESSENTIS.map((r, k) => `<button class="${r === cur ? "on" : ""}" data-rs="${k}">${r}</button>`).join("")}</div>
    <div class="grow"></div><button class="btn" id="rs-ok">${cur ? "Terminé" : "Passer"}</button><button class="link" id="rs-del">Retirer ce moment</button>`);
  $("#rs-ok").onclick = back;
  $("#rs-del").onclick = () => { fixerDose(E, jour, id, doseDe(E, jour, id) - 1); if (!doseDe(E, jour, id) && E.res && E.res[jour]) delete E.res[jour][id]; persist(); back(); };
  gate.querySelectorAll("[data-rs]").forEach((b) => (b.onclick = () => { E.res = E.res || {}; (E.res[jour] = E.res[jour] || {})[id] = RESSENTIS[+b.dataset.rs]; persist(); back(); }));
}
// Vue d'ensemble côté sexualité : des souvenirs, pas de courbe ni de jours « sans ».
function libidoVue(dec) {
  const E = espD(), d = new Date(), t = new Date(d.getFullYear(), d.getMonth() + dec, 1), mois = ymd(t).slice(0, 7);
  const jours = Object.keys(E.jours).filter((j) => j.startsWith(mois)).sort().reverse();
  const bien = jours.reduce((a, j) => a + Object.values((E.res && E.res[j]) || {}).filter((r) => r !== "Mitigé").length, 0);
  show(`<button class="link" id="b-back" style="text-align:left;padding:0 0 10px">‹ Retour</button><h1>Mes moments</h1>
    <div class="datebar"><button id="v-p" aria-label="Mois précédent">‹</button><p class="date" style="text-align:center;color:var(--ink);font-weight:500">${cap(t.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }))}</p><button id="v-n" aria-label="Mois suivant" ${dec >= 0 ? "disabled" : ""}>›</button></div>
    ${bien ? `<p class="bphrase">${bien} moment${bien > 1 ? "s" : ""} qui t'${bien > 1 ? "ont" : "a"} fait du bien.</p>` : ""}
    ${jours.length ? `<div class="card">${jours.map((j) => `<div class="libj"><small>${cap(new Date(j + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }))}</small>${E.jours[j].map((id) => { const x = E.symboles.find((y) => y.id === id); if (!x) return ""; const n = doseDe(E, j, id), r = E.res && E.res[j] && E.res[j][id]; return `<div>${ico(x.ic, 16)} ${esc(x.nom)}${n > 1 ? " × " + n : ""}${r ? ` <span>· ${esc(r)}</span>` : ""}</div>`; }).join("")}</div>`).join("")}</div>` : `<p class="vide">Rien de noté ce mois-ci, et c'est très bien aussi.</p>`}<div class="grow"></div>`);
  $("#b-back").onclick = espaceHome;
  $("#v-p").onclick = () => libidoVue(dec - 1); $("#v-n").onclick = () => libidoVue(dec + 1);
}
function jour() {
  const auj = jourVu === aujourdhui(), futur = jourVu > aujourdhui(), demain = deplacer(aujourdhui(), 1);
  const nDemain = D.items.filter((i) => (i.jour || "") === demain && !i.prive).length;
  const soir = new Date().getHours() >= 17, jr = (i) => (i.jour || aujourdhui()) === jourVu && !i.prive;
  const faits = D.items.filter((i) => jr(i) && i.done && !futur), reste = D.items.filter((i) => jr(i) && (futur || !i.done));
  const [y, m, dd] = jourVu.split("-").map(Number);
  const date = new Date(y, m - 1, dd).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const note = (D.notes || {})[jourVu];
  return `<div class="top"><div class="sun"></div></div>
  <div class="hero"><div class="datebar"><button data-nav="-1" aria-label="Jour précédent">‹</button><p class="date"><button class="calbtn" data-a="cal" aria-label="Ouvrir le calendrier">${ico("cal", 18)}<span>${date.charAt(0).toUpperCase() + date.slice(1)}</span></button></p><button data-nav="1" aria-label="Jour suivant">›</button></div>
  <div class="hrow"><h1>${auj ? bonjour() : futur ? (jourVu === demain ? "Demain" : "À prévoir") : "Ce jour-là"}</h1>${D.weather ? `<div class="meteo" id="meteo"></div>` : ""}</div></div>
  ${auj ? `<button class="demain ${soir || !nDemain ? "hot" : ""}" data-nav="1"><span class="ico">${ico("moon", 22)}</span><span class="tx"><b>Préparer demain</b><small>${nDemain ? nDemain + " chose" + (nDemain > 1 ? "s" : "") + " prévue" + (nDemain > 1 ? "s" : "") : "Une ou deux petites choses suffisent"}</small></span><span class="go">${ico("go", 20)}</span></button>` : ""}
  ${auj && D.reportN ? `<button class="demain hot" data-a="attente"><span class="ico">${ico("clock", 22)}</span><span class="tx"><b>${D.reportN} chose${D.reportN > 1 ? "s" : ""} gardée${D.reportN > 1 ? "s" : ""} en attente</b><small>Prévu${D.reportN > 1 ? "es" : "e"} avant aujourd'hui. Toucher pour les replacer ou les supprimer.</small></span></button>` : ""}
  ${auj && !D.reportN ? `<button class="demain" data-a="attente"><span class="ico">${ico("clock", 22)}</span><span class="tx"><b>En attente</b><small>${attList().length ? attList().length + " chose" + (attList().length > 1 ? "s" : "") + " en réserve" : "Ce que tu gardes pour plus tard"}</small></span></button>` : ""}
  ${futur ? `<p class="vide" style="padding:6px 0 0">Une ou deux petites choses suffisent. Tu pourras tout changer quand tu veux.</p>` : ""}${auj ? "" : `<button class="link" data-nav="0" style="text-align:left;padding:4px 0">Revenir à aujourd'hui</button>`}
  ${faits.length && !futur ? `<h2>${auj ? "Déjà fait" : "Fait ce jour-là"}</h2><div class="card">${faits.map(ligne).join("")}</div>` : ""}
  ${reste.length ? `<h2>${auj ? "Prévu aujourd'hui" : futur ? (jourVu === demain ? "Prévu pour demain" : "Prévu ce jour-là") : "Prévu, pas fait"}</h2><div class="card">${reste.map(ligne).join("")}</div>` : ""}
  <button class="btn addbig" data-a="ajout">${ico("plus", 20, 2)} ${reste.length || faits.length ? "Ajouter une autre action" : "Ajouter une action"}</button>
  ${note ? `<h2>Ce jour-là, en quelques mots</h2><div class="card"><div class="moment" style="white-space:pre-line">${esc(note)}</div></div>` : ""}
  ${!futur ? `<h2>Moments qui comptent</h2>${(() => { const ml = D.moments.filter((m) => m.jour === jourVu); return ml.length ? `<div class="card">${ml.map((m) => `<div class="moment">${m.photos && m.photos.length ? `<img class="mth" src="${m.photos[0]}" alt="">` : ""}<span class="mt">${esc(m.text || (m.audio ? "Un son" : m.lien ? "Un lien" : "Une photo"))}${m.audio && m.text ? ` ${ico("mic", 13)}` : ""}${m.lien && m.text ? ` ${ico("link", 13)}` : ""}</span><button class="x" data-m="${m.id}" aria-label="Modifier ou supprimer" style="opacity:.7">${ico("pen", 17)}</button></div>`).join("")}</div>` : `<button class="momprompt" data-a="souvenir"><b>${auj ? PROMPTS[new Date().getDate() % PROMPTS.length] : "Un bon moment de ce jour-là ?"}</b><small>Un mot, une photo, un son, une musique…</small></button>`; })()}
  <form class="add" id="f-mom"><input id="in-mom" placeholder="${auj ? "Écris-le ici…" : "Un bon moment de ce jour-là…"}" autocomplete="off"><button class="ghost" aria-label="Enregistrer ces mots">${ico("check", 22, 2)}</button></form>
  <button class="btn ghost momplus" data-a="souvenir">${ico("image", 20)} Ajouter une photo, un son ou un fichier</button>` : ""}
  ${suiviCarte(futur)}
  ${libidoCarte(futur)}`;
}
function reglages() {
  const cur = document.body.dataset.theme, s = V.settings(), pin = V.hasPin();
  const lb = s.lastBackup ? new Date(s.lastBackup).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "pas encore";
  const al = s.autoLock;
  return `<h1>Réglages</h1><h2>Apparence</h2><p class="note" style="margin-top:0">Choisis les couleurs qui te ressemblent. Tu peux changer quand tu veux.</p>
  <div class="themes" style="margin-top:14px">${THEMES.map((t) => `<button class="theme ${t.id === cur ? "sel" : ""}" data-theme-id="${t.id}"><div class="sw" style="background:${t.prev || t.bg}"><i style="background:${t.sun}"></i><b style="background:${t.accent}"></b></div><strong>${t.nom}</strong><small>${t.desc}</small></button>`).join("")}</div>
  ${installee() ? "" : `<h2>Installation</h2><div class="card"><button class="setrow" data-a="install"><span>Ajouter à l'écran d'accueil<br><small>Pour avoir l'icône et ouvrir en plein écran</small></span><span>Voir</span></button></div>`}
  ${espaceReglages()}
  <h2>Piliers</h2><div class="card"><button class="setrow" data-a="pil"><span>Mes piliers<br><small>Ajouter, renommer, changer le picto</small></span><span>Voir</span></button></div>
  <h2>Étiquettes</h2><div class="card"><button class="setrow" data-a="etiq"><span>Mes étiquettes<br><small>Créer, renommer, choisir un picto</small></span><span>Voir</span></button></div>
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
  <h2>À propos</h2><div class="card"><button class="setrow" data-a="visite"><span>Visite guidée<br><small>Les grandes fonctions, pas à pas</small></span><span>Lancer</span></button>
    <button class="setrow" data-a="intro"><span>Revoir la présentation<br><small>À quoi sert l'appli, la TCC, les rubriques facultatives</small></span><span>Voir</span></button></div>
  <p class="note" style="text-align:center">Version ${VERSION}</p>
  <h2>Mes données</h2><div class="card"><button class="setrow danger" data-a="wipe"><span>Effacer toutes mes données</span></button></div>`;
}
function bientot(nom) { return `<div class="sun"></div><h1>${nom}</h1><p class="vide">Cette page arrive bientôt. Chaque petit pas compte.</p>`; }
function ajusterScene() {
  const sc = document.getElementById("scene"), h = app.querySelector(".hero"); if (!sc || !h) return;
  sc.style.height = Math.round(h.getBoundingClientRect().bottom + window.scrollY) + "px";
}
window.addEventListener("resize", ajusterScene);
function render(label) {
  app.innerHTML = view === "jour" ? jour() : view === "reglages" ? reglages() : view === "mur" ? mur() : view === "bilan" ? bilanPage() : view === "journal" ? journalPage() : bientot(label);
  if (view !== "jour") { const h = app.querySelector("h1"); if (h) { const w = document.createElement("div"); w.className = "hero"; h.replaceWith(w); w.appendChild(h); } }
  if (view === "jour") chargerMeteo();
  ajusterScene(); requestAnimationFrame(ajusterScene);
}

async function action(a) {
  if (a === "pin") {
    if (V.hasPin()) { const r = await pinScreen({ title: "Ton code actuel", cancel: "Annuler", validate: async (p) => { try { await V.unlockPin(p); return null; } catch (e) { return "Ce n'est pas le bon code."; } } }); if (r.cancel) return back(); }
    const p = await choosePin("Nouveau code", "Annuler"); if (p) await V.setPin(p);
  } else if (a === "nopin") {
    const r = await pinScreen({ title: "Retirer le code", sub: "Entre ton code pour confirmer.", cancel: "Annuler", validate: async (p) => { try { await V.unlockPin(p); return null; } catch (e) { return "Ce n'est pas le bon code."; } } });
    if (!r.cancel) { await V.removePin(); }
  } else if (a === "pasauj") { D.invite = aujourdhui(); persist();
  } else if (a === "ajout") { ajoutScreen(); return;
  } else if (a === "cal") { calMois = null; calendrier(); return;
  } else if (a === "souvenir") { momentScreen(null); return;
  } else if (a === "libido") { libidoChoix(jourVu); return;
  } else if (a === "suivi-open") { espK = "esp"; espaceSuivi(jourVu); return;
  } else if (a === "etiq") { etiquettes(); return;
  } else if (a === "pil") { piliersScreen(); return;
  } else if (a === "attente") { attenteScreen(); return;
  } else if (a.startsWith("vtog:")) { espK = a.slice(5); const E = espD(); E.on = !E.on; persist(); render(); return;
  } else if (a.startsWith("vopen:")) { espK = a.slice(6); espaceHome(); return;
  } else if (a === "visite") { visite(0); return;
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
app.addEventListener("scroll", (e) => {
  const c = e.target; if (!c.dataset || !c.dataset.car) return;
  const k = Math.round(c.scrollLeft / c.clientWidth), box = c.parentElement;
  box.querySelectorAll(".dots i").forEach((d, j) => d.classList.toggle("on", j === k));
  const n = box.querySelector(".cnt"); if (n) n.textContent = `${k + 1} / ${c.children.length}`;
}, true);
app.addEventListener("click", (e) => {
  const zm = e.target.closest("[data-zoom]");
  if (zm) { const [mid, k] = zm.dataset.zoom.split(":"), mm = D.moments.find((x) => x.id === mid); if (mm && mm.photos) visionneuse(mm.photos, Number(k)); return; }
  if (zm) { const [mid, k] = zm.dataset.zoom.split(":"), mm = D.moments.find((x) => x.id === mid); if (mm) { show(`<img src="${mm.photos[Number(k)]}" alt="" style="width:100%;border-radius:18px"><div class="grow"></div><button class="btn" id="z-ok">Fermer</button>`); $("#z-ok").onclick = back; } return; }
  const bf = e.target.closest("[data-bf]");
  if (bf) {
    const k = bf.dataset.bf, [y, m, d] = (bil.ref || aujourdhui()).split("-").map(Number);
    if (k === "tab") bil.tab = bf.dataset.v;
    else if (k === "mode") { bil.mode = bf.dataset.v; bil.ref = aujourdhui(); }
    else { const sens = k === "prec" ? -1 : 1; bil.ref = ymd(bil.mode === "semaine" ? new Date(y, m - 1, d + 7 * sens) : new Date(y, m - 1 + sens, 1)); }
    render(); window.scrollTo(0, 0); return;
  }
  const bl = e.target.closest("[data-bl]");
  if (bl) { bilanListe(bl.dataset.bl); return; }
  const jo = e.target.closest("[data-jo]");
  if (jo) { if (jo.dataset.jo === "pick") choixJourJournal(); else journalScreen(jo.dataset.jo); return; }
  const dq = e.target.closest("[data-dq]");
  if (dq) { const [d, id] = dq.dataset.dq.split(":"); fixerDose(D.esp, jourVu, id, doseDe(D.esp, jourVu, id) + Number(d)); render(); return; }
  const li = e.target.closest("[data-li]");
  if (li) { espK = "sex"; libidoRessenti(jourVu, li.dataset.li); return; }
  const mf = e.target.closest("[data-mf]");
  if (mf) { const v = mf.dataset.v; if (mf.dataset.mf === "tag") murF.tag = murF.tag === v ? null : v; else murF.type = v || null; render(); return; }
  const ed = e.target.closest("[data-e]");
  if (ed) { actionScreen(ed.dataset.e); return; }
  const mo = e.target.closest("[data-m]");
  if (mo) { momentScreen(mo.dataset.m); return; }
  const ch = e.target.closest("[data-cat]");
  if (ch) { ideesScreen(ch.dataset.cat); return; }
  const nav = e.target.closest("[data-nav]");
  if (nav) { const n = Number(nav.dataset.nav); jourVu = n === 0 ? aujourdhui() : deplacer(jourVu, n); if (jourVu > deplacer(aujourdhui(), 730)) jourVu = deplacer(aujourdhui(), 730); render(); return; }
  const t = e.target.closest("[data-t]"), d = e.target.closest("[data-d]"), th = e.target.closest("[data-theme-id]"), a = e.target.closest("button[data-a]");
  if (t) { const it = D.items.find((i) => i.id === t.dataset.t); it.done = !it.done; persist(); render(); }
  else if (d) { D.items = D.items.filter((i) => i.id !== d.dataset.d); persist(); render(); }
  else if (th) { setTheme(th.dataset.themeId); render(); }
  else if (a) action(a.dataset.a);
});
app.addEventListener("change", async (e) => { if (e.target.id === "deb-suivi" && e.target.value) { D.esp.debut = e.target.value; persist(); render(); return; } if (e.target.dataset.a === "auto") await V.setSetting("autoLock", e.target.value); });
app.addEventListener("submit", (e) => {
  e.preventDefault();
  const add = e.target.id === "f-add", inp = add ? $("#in-add") : $("#in-mom"), v = inp.value.trim();
  if (v && add) { inp.value = ""; saisie(v, false); return; }
  if (!v) { if (!add) momentScreen(null); return; }
  D.moments.unshift({ id: newId(), text: v, jour: jourVu, t: Date.now() }); persist();
  render(); if (document.activeElement) document.activeElement.blur(); window.scrollTo(0, document.body.scrollHeight);
});
$("#tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b || !D) return;
  view = b.dataset.view;
  document.querySelectorAll("#tabs button").forEach((x) => x.classList.toggle("on", x === b));
  render(b.dataset.label); window.scrollTo(0, 0);
});

/* ---------- Démarrage ---------- */
[["jour", "sun"], ["mur", "wall"], ["Bilan", "moon"], ["Journal", "pen"], ["reglages", "sliders"]].forEach(([k, n], i) => { document.querySelectorAll("#tabs button")[i].querySelector("span").innerHTML = ico(n, 24, 1.6); });
(async function boot() {
  if (!window.crypto || !crypto.subtle || !window.indexedDB) {
    show(`${sunHead}<h1>Un instant</h1><p>Cet appareil ou cette adresse ne permet pas le chiffrement. Ouvre l'appli depuis son adresse sécurisée (https).</p>`); return;
  }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {});
    let dejaSw = !!navigator.serviceWorker.controller; // recharge seule quand une nouvelle version prend la main
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (dejaSw) { V.flush().finally(() => location.reload()); } dejaSw = true; });
  }
  // Mise à jour simple : au retour dans l'appli, on compare la version en ligne ; si elle a changé, on recharge.
  const verifierVersion = async () => {
    if (VERSION === "dev" || !navigator.onLine) return;
    try {
      const t = await (await fetch("src/app.js?v=" + Date.now(), { cache: "no-store" })).text(), m = t.match(/^const VERSION = "([^"]+)"/m);
      if (!m || m[1] === VERSION) return;
      const occupe = !gate.hidden || [...document.querySelectorAll("input,textarea")].some((i) => i.value && i.type !== "hidden");
      if (occupe) { if (!document.getElementById("maj")) { const b = document.createElement("button"); b.id = "maj"; b.textContent = "Nouvelle version : toucher pour mettre à jour"; b.onclick = () => V.flush().finally(() => location.reload()); document.body.appendChild(b); } return; }
      V.flush().finally(() => location.reload());
    } catch {}
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    verifierVersion();
    if (D && gate.hidden && D.report !== aujourdhui()) { reporterNonFaits(); nettoyerAttente(); jourVu = aujourdhui(); render(); }
  });
  window.addEventListener("pageshow", verifierVersion);
  setTimeout(verifierVersion, 4000);
  if (!(await V.init())) return accueil();
  if (V.hasPin()) return verrou();
  D = await V.openWithoutPin(); ouvrir();
})();
