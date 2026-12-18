// Les 5 thèmes. Chaque thème = un jeu de variables CSS (voir styles.css).
// Pour en ajouter un : l'ajouter ici ET dans styles.css ([data-theme="..."]).
window.THEMES = [
  { id: "aube",     nom: "Aube",       desc: "Bleu doux et soleil",   bg: "#F6F3EC", accent: "#5B8BB0", sun: "#F08A2E" },
  { id: "sauge",    nom: "Sauge",      desc: "Vert tendre, terre",    bg: "#F4EEE2", accent: "#6F8B6E", sun: "#C9744F" },
  { id: "abricot",  nom: "Abricot",    desc: "Chaleur d'été",         bg: "#FBF1E6", accent: "#E08A4E", sun: "#F2B33D" },
  { id: "lavande",  nom: "Lavande",    desc: "Crépuscule paisible",   bg: "#F3F0F7", accent: "#8A7BB5", sun: "#F2A06B" },
  { id: "cycle",    nom: "Cycle du jour", desc: "Suit l'heure : lever, jour, coucher, nuit", bg: "#F2F7FB", prev: "linear-gradient(180deg,#8EC5EC,#F9C27A 60%,#1F2D4A)", accent: "#4F8FC0", sun: "#F5B83D" },
  { id: "nuit",     nom: "Nuit douce", desc: "Sombre et reposant",    bg: "#1E2530", accent: "#8DB7DB", sun: "#F5A24B" }
];
