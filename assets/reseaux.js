// Kit réseaux sociaux d'une offre : visuels (carré et statut) et textes par réseau.
// Les visuels sont dessinés dans le navigateur (canvas), sans service extérieur.
import { lirePuces, criteresIndispensables } from "./appel.js?v=3";

const sansAccents = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
const minuscule = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const dateLongue = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });

export const FORMATS = {
  carre: { l: 1080, h: 1080, nom: "Carré (Facebook, LinkedIn, Instagram, groupes)" },
  statut: { l: 1080, h: 1920, nom: "Statut WhatsApp et stories" },
};
export const THEMES = {
  nuit: { nom: "Bleu nuit", fond: "#0b1026", fond2: "#18214d", texte: "#ffffff", doux: "#aeb8e2", accent: "#6f8bff", badge: "#ff9f1c", badgeTexte: "#0b1026", carte: "#ffffff", carteTexte: "#0b1026", carteDoux: "#5a6280", logo: "logo-white" },
  clair: { nom: "Clair", fond: "#ffffff", fond2: "#eef2ff", texte: "#0b1026", doux: "#5a6280", accent: "#4263f0", badge: "#4263f0", badgeTexte: "#ffffff", carte: "#0b1026", carteTexte: "#ffffff", carteDoux: "#c3cbef", logo: "logo" },
};

// Numéro WhatsApp lisible : 2290154776858 → 01 54 77 68 58.
export function numeroLisible(n) {
  let d = String(n || "").replace(/\D/g, "");
  if (d.startsWith("229")) d = d.slice(3);
  return d.replace(/(\d{2})(?=\d)/g, "$1 ").trim();
}

/** Contenu commun aux visuels et aux textes. */
export function contenuOffre(d, { entreprise = false, salaire = false, indispensables = null } = {}) {
  const { missions, profil } = lirePuces(d.details);
  const essentiels = (indispensables ?? criteresIndispensables(d)).filter(Boolean).slice(0, 3);
  const deja = new Set(essentiels.map((x) => sansAccents(x).toLowerCase().slice(0, 25)));
  const nomEntreprise = d.entreprises?.nom || d.client || "";
  return {
    titre: d.titre,
    ville: d.ville || "",
    contrat: d.contrat || "",
    experience: d.experience_min ? `${d.experience_min} an${d.experience_min > 1 ? "s" : ""} d'expérience minimum` : "",
    salaire: salaire && d.salaire ? d.salaire : "",
    entreprise: entreprise && nomEntreprise ? nomEntreprise : "",
    echeance: d.echeance ? dateLongue(d.echeance) : "",
    nbPostes: d.nb_postes > 1 ? d.nb_postes : 0,
    domaine: d.domaine || "",
    indispensables: essentiels,
    missions: missions.slice(0, 4),
    profil: profil.filter((p) => !/^etre disponible|^disponible/i.test(sansAccents(p)) && ![...deja].some((k) => sansAccents(p).toLowerCase().startsWith(k.slice(0, 18)))).slice(0, 3),
  };
}

// Mots-dièse : génériques, ville et domaine.
function hashtags(c) {
  const tags = ["Recrutement", "Emploi", "OffreDEmploi", "Bénin"];
  if (c.ville) tags.push(c.ville.replace(/[^\p{L}\d]/gu, ""));
  const dom = { "Hôtellerie, restauration & tourisme": "Hôtellerie", "Commerce & vente": "Commercial", "Comptabilité & finance": "Comptabilité", "Informatique & digital": "Informatique", "Administration & secrétariat": "Administration", "Ressources humaines": "RH", "Transport & logistique": "Logistique", "BTP & génie civil": "BTP", "Banque & assurance": "Banque", "Marketing & communication": "Marketing", "Santé": "Santé" }[c.domaine];
  if (dom) tags.push(dom);
  return [...new Set(tags)].map((t) => `#${t}`).join(" ");
}

/** Textes prêts à publier, un par réseau. `liens` : un lien suivi par réseau. */
export function textesReseaux(d, liens, options = {}, contact = "") {
  const c = contenuOffre(d, options);
  const infos = [c.ville, c.contrat, c.experience, c.salaire].filter(Boolean);
  const qui = c.entreprise ? `${c.entreprise} recrute` : "On recrute";
  const liste = (items, puce) => items.map((x) => `${puce} ${x}`).join("\n");
  const limite = c.echeance ? `⏳ Date limite : ${c.echeance}` : "⏳ Poste à pourvoir rapidement";
  const tel = contact ? numeroLisible(contact) : "";

  const whatsapp = [
    `📢 *${qui} : ${c.titre}*${c.nbPostes ? ` (${c.nbPostes} postes)` : ""}`,
    infos.length ? `📍 ${infos.join(" · ")}` : "",
    c.indispensables.length ? `\n🔴 *Indispensable pour postuler*\n${liste(c.indispensables, "✅")}` : "",
    c.missions.length ? `\n🎯 *Les missions*\n${liste(c.missions.slice(0, 3), "•")}` : "",
    c.profil.length ? `\n➕ *Aussi apprécié*\n${liste(c.profil, "•")}` : "",
    `\n👉 Postule avec ton CV, ça prend 2 minutes :\n${liens.whatsapp}`,
    `\n${limite}`,
    "Tu connais quelqu'un qui correspond ? Partage-lui l'offre 🙏",
  ].filter(Boolean).join("\n");

  const facebook = [
    `📢 ${qui.toUpperCase()} : ${c.titre.toUpperCase()}${c.nbPostes ? ` (${c.nbPostes} postes)` : ""}`,
    infos.length ? `📍 ${infos.join(" · ")}` : "",
    c.indispensables.length ? `\n🔴 INDISPENSABLE POUR POSTULER\n${liste(c.indispensables, "✅")}` : "",
    c.missions.length ? `\n🎯 Les missions\n${liste(c.missions, "▪️")}` : "",
    c.profil.length ? `\n➕ Aussi apprécié\n${liste(c.profil, "▪️")}` : "",
    `\n👉 Pour postuler, dépose ton CV ici (2 minutes) :\n${liens.facebook}`,
    tel ? `📲 Une question ? WhatsApp : ${tel}` : "",
    `\n${limite}`,
    "Tague quelqu'un qui correspond à ce profil 👇",
    `\n${hashtags(c)}`,
  ].filter(Boolean).join("\n");

  const linkedin = [
    `${c.entreprise ? `${c.entreprise} recrute` : "Nous recrutons"} : ${c.titre}${c.ville ? ` (${c.ville})` : ""}`,
    c.entreprise ? `\nNous accompagnons ${c.entreprise} dans ce recrutement.` : "\nPour le compte de l'une de nos entreprises partenaires, nous recherchons un profil pour ce poste.",
    infos.length ? `Conditions : ${infos.join(", ")}.` : "",
    c.indispensables.length ? `\nCritères indispensables :\n${liste(c.indispensables, "✔")}` : "",
    c.missions.length ? `\nMissions principales :\n${liste(c.missions, "–")}` : "",
    c.profil.length ? `\nAtouts appréciés :\n${liste(c.profil, "–")}` : "",
    `\nPour postuler, déposez votre CV en ligne : ${liens.linkedin}`,
    c.echeance ? `Date limite : ${c.echeance}.` : "",
    "\nMerci de partager autour de vous : le bon profil est peut-être dans votre réseau.",
    `\n${hashtags(c)}`,
  ].filter(Boolean).join("\n");

  const statut = `📢 On recrute : ${c.titre}${c.ville ? ` à ${c.ville}` : ""} !${c.indispensables.length ? `\n✅ Indispensable : ${c.indispensables.map(minuscule).join(" ; ")}` : ""}\n👉 Postule ici : ${liens.statut}`;

  const chaine = [
    `📢 *Nouvelle offre : ${c.titre}*`,
    infos.length ? `📍 ${infos.join(" · ")}` : "",
    c.indispensables.length ? `\n🔴 *Indispensable*\n${liste(c.indispensables, "✅")}` : "",
    c.missions.length ? `\n🎯 *Missions*\n${liste(c.missions.slice(0, 3), "•")}` : "",
    `\n👉 Postule ici : ${liens.chaine}`,
    limite,
  ].filter(Boolean).join("\n");

  return { whatsapp, chaine, statut, facebook, linkedin };
}

// ---------- Dessin ----------
const images = {};
function chargerImage(src) {
  if (!images[src]) images[src] = new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
  return images[src];
}
let qrPromesse;
function chargerQr() {
  if (window.qrcode) return Promise.resolve(window.qrcode);
  qrPromesse ??= new Promise((ok) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js";
    s.onload = () => ok(window.qrcode || null);
    s.onerror = () => ok(null);
    document.head.appendChild(s);
  });
  return qrPromesse;
}
export async function pret() {
  await Promise.all([
    document.fonts?.load("800 80px Poppins"), document.fonts?.load("700 40px Poppins"),
    document.fonts?.load("700 32px Manrope"), document.fonts?.load("500 32px Manrope"),
  ].filter(Boolean)).catch(() => {});
  await chargerQr();
}

function lignes(ctx, texte, largeur) {
  const mots = String(texte).split(/\s+/);
  const res = [];
  let l = "";
  for (const m of mots) {
    const essai = l ? `${l} ${m}` : m;
    if (ctx.measureText(essai).width > largeur && l) { res.push(l); l = m; } else l = essai;
  }
  if (l) res.push(l);
  return res;
}
// Coupe à `max` lignes, avec des points de suspension si besoin.
function couper(ctx, texte, largeur, max) {
  const ls = lignes(ctx, texte, largeur);
  if (ls.length <= max) return ls;
  const garde = ls.slice(0, max);
  let der = garde[max - 1];
  while (ctx.measureText(`${der}…`).width > largeur && der.includes(" ")) der = der.slice(0, der.lastIndexOf(" "));
  garde[max - 1] = `${der.replace(/[,;:]$/, "")}…`;
  return garde;
}
function arrondi(ctx, x, y, l, h, r) {
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, l, h, r) : ctx.rect(x, y, l, h);
}

/**
 * Dessine le visuel de l'offre.
 * opts : { format, theme, couleur (couleur du domaine), lien (pour le QR), site, contact, entreprise, salaire, base }
 */
export async function dessinerVisuel(canvas, d, opts) {
  const F = FORMATS[opts.format] || FORMATS.carre;
  const T = THEMES[opts.theme] || THEMES.nuit;
  const c = contenuOffre(d, opts);
  const story = opts.format === "statut";
  canvas.width = F.l;
  canvas.height = F.h;
  const ctx = canvas.getContext("2d");
  const M = 84;
  const L = F.l - 2 * M;

  // Fond et motif : l'anneau de la loupe du logo, en grand et discret.
  ctx.fillStyle = T.fond;
  ctx.fillRect(0, 0, F.l, F.h);
  ctx.save();
  ctx.globalAlpha = opts.theme === "clair" ? 1 : 0.55;
  ctx.strokeStyle = T.fond2;
  ctx.lineWidth = 120;
  ctx.beginPath();
  ctx.arc(F.l - 40, story ? 520 : 300, story ? 330 : 260, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Bande de la couleur du domaine, comme l'onglet d'un classeur.
  ctx.fillStyle = opts.couleur || T.accent;
  ctx.fillRect(0, 0, 18, F.h);

  let y = story ? 130 : 70;
  // Logo
  try {
    const logo = await chargerImage(`${opts.base}assets/brand/${T.logo}.png?v=4`);
    const h = story ? 110 : 84;
    ctx.drawImage(logo, M, y, (logo.width / logo.height) * h, h);
  } catch { /* logo absent : on continue sans */ }
  // Pastille « On recrute »
  ctx.font = `700 ${story ? 34 : 30}px Manrope`;
  const etiquette = c.nbPostes ? `${c.nbPostes} POSTES À POURVOIR` : "ON RECRUTE";
  const lb = ctx.measureText(etiquette).width + 56;
  const hb = story ? 70 : 62;
  arrondi(ctx, F.l - M - lb, y + (story ? 20 : 15), lb, hb, hb / 2);
  ctx.fillStyle = T.badge;
  ctx.fill();
  ctx.fillStyle = T.badgeTexte;
  ctx.textBaseline = "middle";
  ctx.fillText(etiquette, F.l - M - lb + 28, y + (story ? 20 : 15) + hb / 2 + 1);
  ctx.textBaseline = "alphabetic";
  y += story ? 250 : 166;

  // Onglet du domaine
  if (c.domaine && c.domaine !== "Autre domaine") {
    ctx.font = `700 ${story ? 30 : 26}px Manrope`;
    const dl = ctx.measureText(c.domaine.toUpperCase()).width + 40;
    arrondi(ctx, M, y - (story ? 44 : 40), dl, story ? 58 : 52, [12, 12, 12, 12]);
    ctx.fillStyle = opts.couleur || T.accent;
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(c.domaine.toUpperCase(), M + 20, y - (story ? 6 : 5));
    y += story ? 46 : 40;
  }

  // Intitulé du poste : la taille s'adapte pour tenir en 3 lignes.
  let taille = story ? 108 : 84;
  let titre;
  for (; taille >= 54; taille -= 4) {
    ctx.font = `800 ${taille}px Poppins`;
    titre = lignes(ctx, c.titre, L);
    if (titre.length <= (story ? 3 : 2)) break;
  }
  titre = couper(ctx, c.titre, L, story ? 3 : 3);
  ctx.fillStyle = T.texte;
  for (const l of titre) {
    y += taille * 1.08;
    ctx.fillText(l, M, y);
  }

  // Entreprise, ville, contrat…
  const infos = [c.entreprise, c.ville, c.contrat, c.experience, c.salaire].filter(Boolean);
  if (infos.length) {
    y += story ? 70 : 52;
    ctx.font = `700 ${story ? 38 : 31}px Manrope`;
    ctx.fillStyle = T.doux;
    for (const l of couper(ctx, infos.join("  ·  "), L, 2)) {
      ctx.fillText(l, M, y);
      y += story ? 50 : 44;
    }
    y -= story ? 50 : 44;
  }

  // Bloc du bas : comment postuler + QR code.
  const hCarte = story ? 420 : 224;
  const yCarte = F.h - M - hCarte - (story ? 90 : 0);
  // Missions (puis profil sur le format statut), dans l'espace disponible.
  // Les critères indispensables passent en premier : ce sont eux qui trient les candidatures.
  const blocs = [];
  if (c.indispensables.length) blocs.push(["INDISPENSABLE", c.indispensables, true]);
  blocs.push(["MISSIONS", c.missions.slice(0, story ? 3 : 2), false]);
  if (story && c.profil.length && !c.indispensables.length) blocs.push(["PROFIL RECHERCHÉ", c.profil, false]);
  const tailleLigne = story ? 38 : 30;
  const interligne = tailleLigne * 1.35;
  const yMax = yCarte - (story ? 70 : c.echeance ? 66 : 40);
  y += story ? 90 : 50;
  for (const [nom, items, essentiel] of blocs) {
    if (!items.length || y + 40 > yMax) continue;
    ctx.font = `700 ${story ? 28 : 25}px Manrope`;
    ctx.fillStyle = essentiel ? T.badge : T.accent;
    ctx.fillText(nom.split("").join(String.fromCharCode(8202)), M, y);
    y += story ? 58 : 40;
    for (const item of items) {
      ctx.font = `${essentiel ? 700 : 500} ${tailleLigne}px Manrope`;
      const ls = couper(ctx, item, L - 44, story ? 2 : 1);
      if (y + (ls.length - 1) * interligne > yMax) break;
      if (essentiel) {
        // Coche dans une pastille : on repère d'un coup d'œil ce qui est exigé.
        const r = story ? 17 : 15;
        const cx = M + r;
        const cy = y - tailleLigne * 0.34;
        ctx.fillStyle = T.badge;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = T.badgeTexte;
        ctx.lineWidth = story ? 4 : 3.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.45, cy + r * 0.02);
        ctx.lineTo(cx - r * 0.1, cy + r * 0.38);
        ctx.lineTo(cx + r * 0.48, cy - r * 0.35);
        ctx.stroke();
      } else {
        ctx.fillStyle = opts.couleur || T.accent;
        arrondi(ctx, M, y - tailleLigne * 0.62, 16, 16, 4);
        ctx.fill();
      }
      ctx.fillStyle = T.texte;
      ls.forEach((l, i) => ctx.fillText(l, M + 44, y + i * interligne));
      y += ls.length * interligne + (story ? 22 : 8);
    }
    y += story ? 44 : 30;
  }

  arrondi(ctx, M, yCarte, L, hCarte, 32);
  ctx.fillStyle = T.carte;
  ctx.fill();
  const qr = window.qrcode && opts.lien ? window.qrcode(0, "M") : null;
  const tQr = story ? 260 : 170;
  const p = story ? 56 : 32;
  let lTexte = L - 2 * p;
  if (qr) {
    qr.addData(opts.lien);
    qr.make();
    const n = qr.getModuleCount();
    const xQ = M + L - p - tQr;
    const yQ = yCarte + (hCarte - tQr) / 2;
    ctx.fillStyle = "#ffffff";
    arrondi(ctx, xQ - 10, yQ - 10, tQr + 20, tQr + 20, 12);
    ctx.fill();
    const cel = tQr / n;
    ctx.fillStyle = "#0b1026";
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) ctx.fillRect(xQ + k * cel, yQ + r * cel, Math.ceil(cel), Math.ceil(cel));
    lTexte -= tQr + 40;
  }
  let yt = yCarte + p + (story ? 60 : 46);
  ctx.fillStyle = T.carteTexte;
  ctx.font = `700 ${story ? 48 : 40}px Poppins`;
  for (const l of couper(ctx, "Postule en 2 minutes", lTexte, 2)) { ctx.fillText(l, M + p, yt); yt += story ? 62 : 50; }
  ctx.font = `500 ${story ? 32 : 27}px Manrope`;
  ctx.fillStyle = T.carteDoux;
  yt += story ? 6 : 2;
  for (const l of couper(ctx, qr ? "Scanne le QR code ou va sur" : "Dépose ton CV sur", lTexte, 2)) { ctx.fillText(l, M + p, yt); yt += story ? 42 : 36; }
  ctx.font = `700 ${story ? 34 : 28}px Manrope`;
  ctx.fillStyle = T.carteTexte;
  for (const l of couper(ctx, opts.site, lTexte, 2)) { ctx.fillText(l, M + p, yt); yt += story ? 44 : 36; }
  if (opts.contact && yt + 10 < yCarte + hCarte - 16) {
    ctx.font = `500 ${story ? 32 : 26}px Manrope`;
    ctx.fillStyle = T.carteDoux;
    ctx.fillText(`WhatsApp : ${numeroLisible(opts.contact)}`, M + p, yt + (story ? 14 : 6));
  }

  // Date limite, sous la carte (statut) ou dans la marge du bas.
  if (c.echeance) {
    ctx.font = `700 ${story ? 36 : 26}px Manrope`;
    ctx.fillStyle = T.badge;
    ctx.fillText(`Date limite : ${c.echeance}`, M, story ? yCarte + hCarte + 70 : yCarte - 24);
  }
  return canvas;
}

export const nomFichier = (d, format) => `offre-${sansAccents(d.titre).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40)}-${format}.png`;
