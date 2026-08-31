/* =====================================================================
   EDUK'AFRIKA — Parcours d'apprentissage personnalisé
   • Recommandations calculées SUR L'APPAREIL de l'élève, à partir de
     son niveau, ses objectifs, ses matières préférées et SES résultats
     réels (quiz/exercices) — rien n'est inventé, aucune fausse stat.
   • 100 % hors ligne : le catalogue et l'historique vivent en local.
   ===================================================================== */

import { MATIERES, SAVOIRS, savoirDeMatiere, CLASSES, classeLabel, type Savoir } from "./data";
import { charge, sauve } from "./lib";

/* ---------------- Types ---------------- */

export interface ProfilParcours {
  prenom: string;
  classeId: string | null;
  objectifs: string[];
  favorites: string[];
  autoEval: Record<string, 1 | 2 | 3>; // 3 = à l'aise · 2 = ça va · 1 = je bloque
  creeLe: string;
}

export interface Question { q: string; opts: string[]; bonne: number; pourquoi: string; matiereId: string; savoirId: string; }

export type TypeActivite = "cours" | "exercice" | "capsule" | "quiz";

export interface Activite {
  id: string; type: TypeActivite; matiereId: string; savoirId: string;
  titre: string; duree: number; xp: number;
  questions?: Question[]; ecrans?: string[];
}

export interface EntreeHistorique {
  id: string; activiteId: string; matiereId: string; type: TypeActivite;
  date: string; score: number | null; xp: number;
}

export interface Notif { id: string; texte: string; icone: string; date: string; lue: boolean; }
export interface Reglages { actif: boolean; heure: string; maxJour: number; }

export interface LigneDefi { label: string; matiereId?: string; type?: TypeActivite; cible: number; }
export interface Defi { semaine: string; lignes: LigneDefi[]; fait: boolean; }

/* ---------------- Clés de stockage (tout reste sur l'appareil) ---------------- */

export const CLES = {
  profil: "parcours.profil",
  historique: "parcours.historique",
  badges: "parcours.badges",
  notifs: "parcours.notifs",
  reglages: "parcours.reglages",
  defi: "parcours.defi",
  dernieresNotifs: "parcours.notifsJour",
};

/* ---------------- Banque de questions vérifiées (liées au programme) ---------------- */

export const QUESTIONS: Question[] = [
  { matiereId: "mathematiques", savoirId: "math-equations", q: "Résous : 3x + 5 = 20", opts: ["x = 3", "x = 5", "x = 15"], bonne: 1, pourquoi: "3x = 20 − 5 = 15, puis x = 15 ÷ 3 = 5." },
  { matiereId: "mathematiques", savoirId: "math-equations", q: "Dans ax + b = c, que fait-on en premier ?", opts: ["On divise par c", "On isole le terme en x", "On remplace x par 0"], bonne: 1, pourquoi: "On passe b de l'autre côté en changeant son signe : ax = c − b." },
  { matiereId: "mathematiques", savoirId: "math-fractions", q: "Simplifie 8/12", opts: ["2/3", "3/4", "4/6"], bonne: 0, pourquoi: "8 et 12 se divisent tous les deux par 4 : 8÷4 = 2 et 12÷4 = 3." },
  { matiereId: "mathematiques", savoirId: "math-fractions", q: "1/4 + 1/4 = ?", opts: ["2/8", "1/2", "1/16"], bonne: 1, pourquoi: "Même dénominateur : on additionne les numérateurs, 2/4 = 1/2." },
  { matiereId: "mathematiques", savoirId: "math-pythagore", q: "L'hypoténuse d'un triangle rectangle est…", opts: ["le plus petit côté", "le côté face à l'angle droit", "toujours horizontale"], bonne: 1, pourquoi: "C'est le côté opposé à l'angle droit — et le plus long." },
  { matiereId: "mathematiques", savoirId: "math-pythagore", q: "Triangle rectangle : AB = 3, AC = 4. Combien vaut BC (hypoténuse) ?", opts: ["5", "7", "12"], bonne: 0, pourquoi: "BC² = 3² + 4² = 9 + 16 = 25, donc BC = √25 = 5." },
  { matiereId: "mathematiques", savoirId: "math-probas", q: "On lance un dé à 6 faces. P(obtenir un nombre pair) = ?", opts: ["1/6", "1/2", "1/3"], bonne: 1, pourquoi: "3 cas favorables (2, 4, 6) sur 6 : 3/6 = 1/2." },
  { matiereId: "mathematiques", savoirId: "math-fonctions", q: "f(x) = 2x + 1. Image de 3 ?", opts: ["5", "6", "7"], bonne: 2, pourquoi: "f(3) = 2×3 + 1 = 7." },
  { matiereId: "francais", savoirId: "fr-nature-fonction", q: "Quelle est la nature du mot « rapidement » ?", opts: ["adjectif", "adverbe", "verbe"], bonne: 1, pourquoi: "Il modifie un verbe (courir rapidement) : c'est un adverbe." },
  { matiereId: "francais", savoirId: "fr-nature-fonction", q: "Le COD répond à la question…", opts: ["verbe + qui ? / quoi ?", "verbe + à qui ?", "où ? quand ?"], bonne: 0, pourquoi: "Le COD complète le verbe sans préposition : « manger quoi ? »." },
  { matiereId: "francais", savoirId: "fr-figures", q: "« Il rugit comme un lion » — quelle figure de style ?", opts: ["métaphore", "comparaison", "hyperbole"], bonne: 1, pourquoi: "L'outil de comparaison « comme » est présent." },
  { matiereId: "francais", savoirId: "fr-conjugaison", q: "Imparfait de « finir » avec « je » :", opts: ["je finissais", "je finisais", "je finissai"], bonne: 0, pourquoi: "Radical de « nous finissons » (finiss-) + terminaison -ais." },
  { matiereId: "francais", savoirId: "fr-conjugaison", q: "Passé simple, 1er groupe : « il chant… »", opts: ["-ait", "-a", "-as"], bonne: 1, pourquoi: "3e personne du passé simple en -a : il chanta." },
  { matiereId: "physique", savoirId: "phy-ohm", q: "La loi d'Ohm s'écrit :", opts: ["U = R × I", "U = R + I", "I = R × U"], bonne: 0, pourquoi: "Tension (V) = résistance (Ω) × intensité (A)." },
  { matiereId: "physique", savoirId: "phy-unites", q: "2 ampères = ?", opts: ["200 mA", "2000 mA", "0,2 mA"], bonne: 1, pourquoi: "1 A = 1000 mA, donc 2 A = 2000 mA." },
  { matiereId: "physique", savoirId: "phy-ohm", q: "Dans un circuit en série, l'intensité est…", opts: ["différente partout", "la même partout", "nulle"], bonne: 1, pourquoi: "Le courant ne « se perd » pas : même intensité en tout point." },
  { matiereId: "physique", savoirId: "phy-mole", q: "n = m / M — que représente M ?", opts: ["la masse", "la masse molaire (g/mol)", "le volume"], bonne: 1, pourquoi: "Quantité de matière = masse ÷ masse molaire." },
  { matiereId: "svt", savoirId: "svt-cellule", q: "La cellule végétale possède, contrairement à l'animale :", opts: ["un noyau", "des chloroplastes", "une membrane"], bonne: 1, pourquoi: "Chloroplastes (et paroi) sont propres au végétal." },
  { matiereId: "svt", savoirId: "svt-photosynthese", q: "La photosynthèse rejette :", opts: ["du dioxyde de carbone", "du dioxygène", "de l'azote"], bonne: 1, pourquoi: "CO₂ + H₂O → matière organique + O₂ (à la lumière)." },
  { matiereId: "svt", savoirId: "svt-genetique", q: "Un allèle récessif s'exprime…", opts: ["en un seul exemplaire", "en deux exemplaires", "jamais"], bonne: 1, pourquoi: "Il faut deux copies pour qu'il s'exprime face à un dominant." },
  { matiereId: "svt", savoirId: "svt-cellule", q: "L'information génétique est portée par :", opts: ["la membrane", "le noyau (ADN)", "la vacuole"], bonne: 1, pourquoi: "L'ADN est dans le noyau, organisé en chromosomes." },
  { matiereId: "histoire", savoirId: "hist-independance", q: "Indépendance de la Côte d'Ivoire :", opts: ["7 août 1960", "11 juillet 1960", "7 août 1958"], bonne: 0, pourquoi: "Avec Félix Houphouët-Boigny comme premier président." },
  { matiereId: "histoire", savoirId: "hist-espace-ivoirien", q: "Capitale politique et administrative de la Côte d'Ivoire :", opts: ["Abidjan", "Yamoussoukro", "Bouaké"], bonne: 1, pourquoi: "Abidjan est la capitale économique." },
  { matiereId: "histoire", savoirId: "hist-independance", q: "« L'année de l'Afrique » (17 indépendances) :", opts: ["1958", "1960", "1962"], bonne: 1, pourquoi: "1960 — dont la Côte d'Ivoire le 7 août." },
  { matiereId: "anglais", savoirId: "ang-present", q: "She ___ to school every day.", opts: ["go", "goes", "going"], bonne: 1, pourquoi: "Present simple, 3e personne : verbe + s." },
  { matiereId: "anglais", savoirId: "ang-present", q: "Look! It ___ raining.", opts: ["is", "does", "are"], bonne: 0, pourquoi: "Action en cours (Look!) : present continuous, be + V-ing." },
  { matiereId: "edhc", savoirId: "edhc-droits", q: "La loi fondamentale de la République est :", opts: ["le décret", "la Constitution", "l'arrêté"], bonne: 1, pourquoi: "Elle organise les institutions et garantit les libertés." },
  { matiereId: "philosophie", savoirId: "phi-dissertation", q: "Le plan dialectique suit :", opts: ["thèse → objection → dépassement", "intro → récit → fin", "oui → non"], bonne: 0, pourquoi: "I. Thèse · II. Objection/limites · III. Dépassement nuancé." },
];

/* ---------------- Catalogue généré depuis la base vérifiée ---------------- */

const matiereDe = (savoirId: string) => savoirDeMatiere(savoirId);

function ecransCapsule(s: Savoir): string[] {
  const pts = s.contenu.split("\n").filter(Boolean).map((p) => p.replace(/^[•\-]\s*/, ""));
  const mi = Math.ceil(pts.length / 2);
  return [
    `⚡ ${s.titre}`,
    pts.slice(0, mi).join("\n\n"),
    pts.slice(mi).join("\n\n") || "Relis la fiche de cours pour aller plus loin.",
    `À retenir : ${pts[0] ?? s.titre}`,
  ];
}

function construireCatalogue(): Activite[] {
  const out: Activite[] = [];
  for (const s of SAVOIRS) {
    const mid = matiereDe(s.id);
    out.push({ id: `cours-${s.id}`, type: "cours", matiereId: mid, savoirId: s.id, titre: s.titre, duree: 6, xp: 10, ecrans: s.contenu.split("\n").filter(Boolean) });
    out.push({ id: `capsule-${s.id}`, type: "capsule", matiereId: mid, savoirId: s.id, titre: `Capsule · ${s.titre}`, duree: 3, xp: 15, ecrans: ecransCapsule(s) });
  }
  QUESTIONS.forEach((qq, i) => {
    out.push({ id: `exo-${i}`, type: "exercice", matiereId: qq.matiereId, savoirId: qq.savoirId, titre: `Exercice éclair · ${qq.q.length > 52 ? qq.q.slice(0, 52) + "…" : qq.q}`, duree: 4, xp: 12, questions: [qq] });
  });
  const parMatiere = new Map<string, Question[]>();
  QUESTIONS.forEach((qq) => { const l = parMatiere.get(qq.matiereId) ?? []; l.push(qq); parMatiere.set(qq.matiereId, l); });
  parMatiere.forEach((liste, mid) => {
    for (let i = 0; i < liste.length; i += 3) {
      const paquet = liste.slice(i, i + 3);
      if (paquet.length < 2) { out.push({ id: `quiz-${mid}-${i}`, type: "quiz", matiereId: mid, savoirId: paquet[0].savoirId, titre: `Quiz · ${MATIERES.find((m) => m.id === mid)?.nom} (${paquet.length} question)`, duree: 4, xp: 15, questions: paquet }); continue; }
      out.push({ id: `quiz-${mid}-${i}`, type: "quiz", matiereId: mid, savoirId: paquet[0].savoirId, titre: `Quiz · ${MATIERES.find((m) => m.id === mid)?.nom} (${paquet.length} questions)`, duree: 8, xp: 25, questions: paquet });
    }
  });
  return out;
}

export const CATALOGUE: Activite[] = construireCatalogue();

/* ---------------- Petites fonctions de temps ---------------- */

export const dateJour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function cleSemaine(d = new Date()): string {
  const copie = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const jour = (copie.getUTCDay() + 6) % 7;
  copie.setUTCDate(copie.getUTCDate() - jour + 3);
  const premJeudi = new Date(Date.UTC(copie.getUTCFullYear(), 0, 4));
  const j = (premJeudi.getUTCDay() + 6) % 7;
  premJeudi.setUTCDate(premJeudi.getUTCDate() - j + 3);
  const semaine = 1 + Math.round(((copie.getTime() - premJeudi.getTime()) / 86400000 - 3 + ((premJeudi.getUTCDay() + 6) % 7)) / 7);
  return `${copie.getUTCFullYear()}-S${String(semaine).padStart(2, "0")}`;
}

const memeJour = (iso: string, jour: string) => iso.startsWith(jour);

export function serieJours(hist: EntreeHistorique[]): number {
  const jours = new Set(hist.map((h) => h.date.slice(0, 10)));
  if (jours.size === 0) return 0;
  let n = 0;
  const d = new Date();
  if (!jours.has(dateJour(d))) d.setDate(d.getDate() - 1); // la série tient jusqu'à ce soir
  while (jours.has(dateJour(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function minutesSemaine(hist: EntreeHistorique[], semaine: string): number {
  const joursDeLaSemaine = new Set(
    hist.map((h) => new Date(h.date)).filter((d) => cleSemaine(d) === semaine)
      .map((d) => dateJour(d))
  );
  return hist.filter((h) => joursDeLaSemaine.has(h.date.slice(0, 10)) && cleSemaine(new Date(h.date)) === semaine)
    .reduce((s, h) => s + (CATALOGUE.find((a) => a.id === h.activiteId)?.duree ?? 5), 0);
}

/* ---------------- XP & niveaux (thèmes baobab) ---------------- */

export const NIVEAUX = [
  { nom: "Graine", seuil: 0, icone: "feuille" },
  { nom: "Pousse", seuil: 120, icone: "feuille" },
  { nom: "Jeune Baobab", seuil: 300, icone: "chemin" },
  { nom: "Baobab", seuil: 600, icone: "chemin" },
  { nom: "Grand Baobab", seuil: 1000, icone: "trophee" },
  { nom: "Forêt sacrée", seuil: 1600, icone: "trophee" },
];

export const xpTotal = (hist: EntreeHistorique[]) => hist.reduce((s, h) => s + h.xp, 0);

export function niveauPour(xp: number) {
  let idx = 0;
  NIVEAUX.forEach((n, i) => { if (xp >= n.seuil) idx = i; });
  const actuel = NIVEAUX[idx];
  const prochain = NIVEAUX[idx + 1];
  const progression = prochain ? (xp - actuel.seuil) / (prochain.seuil - actuel.seuil) : 1;
  return { idx, actuel, prochain, progression: Math.min(1, progression) };
}

/* ---------------- Taux de réussite & difficultés ---------------- */

export function tauxReussite(matiereId: string, profil: ProfilParcours | null, hist: EntreeHistorique[]): number {
  const scores = hist.filter((h) => h.matiereId === matiereId && h.score != null).map((h) => h.score as number);
  if (scores.length >= 2) return scores.reduce((s, x) => s + x, 0) / scores.length;
  const ae = profil?.autoEval[matiereId];
  if (ae) return ae === 3 ? 0.8 : ae === 2 ? 0.55 : 0.3;
  if (scores.length === 1) return scores[0];
  return 0.5;
}

export function difficultes(profil: ProfilParcours | null, hist: EntreeHistorique[]): { matiereId: string; taux: number; statut: "a_renforcer" | "correct" | "point_fort" }[] {
  const groupe = profil?.classeId && profil.classeId.length > 2 ? "lycee" : "college";
  return MATIERES.filter((m) => m.groupes.includes(groupe))
    .map((m) => {
      const taux = tauxReussite(m.id, profil, hist);
      return { matiereId: m.id, taux, statut: taux < 0.5 ? "a_renforcer" as const : taux > 0.75 ? "point_fort" as const : "correct" as const };
    })
    .sort((a, b) => a.taux - b.taux);
}

/* ---------------- Recommandations du jour (déterministes par date) ---------------- */

function hacher(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function alea(seed: number) {
  let a = seed;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const OBJECTIF_MATIERES: [RegExp, string[]][] = [
  [/math/i, ["mathematiques"]],
  [/fran[çc]ais/i, ["francais"]],
  [/bepc/i, CLASSES.filter((c) => c.groupe === "college").map(() => "")], // spécial : toutes matières collège
  [/bac/i, []],
];

function objectifTouche(objectifs: string[], matiereId: string, groupe: "college" | "lycee"): boolean {
  return objectifs.some((o) => {
    if (/bepc/i.test(o)) return groupe === "college";
    if (/bac/i.test(o)) return groupe === "lycee";
    for (const [re, ms] of OBJECTIF_MATIERES) {
      if (re.test(o) && ms.length) return ms.includes(matiereId);
    }
    if (/r[ée]gulier|composition/i.test(o)) return true;
    return false;
  });
}

export interface PasDuJour { activite: Activite; fait: boolean; }

export function pasDuJour(profil: ProfilParcours, hist: EntreeHistorique[], jour = dateJour()): PasDuJour[] {
  const rnd = alea(hacher(jour + profil.prenom + (profil.classeId ?? "x")));
  const groupe = profil.classeId && profil.classeId.length > 2 ? "lycee" : "college";
  const recentes = new Set(hist.filter((h) => Date.now() - new Date(h.date).getTime() < 7 * 86400000).map((h) => h.activiteId));
  const groupeMatiere = (m: string) => MATIERES.find((x) => x.id === m)?.groupes.includes(groupe) ?? true;

  const scores = CATALOGUE
    .filter((a) => groupeMatiere(a.matiereId))
    .map((a) => {
      let s = 0;
      s += (1 - tauxReussite(a.matiereId, profil, hist)) * 42;        // difficultés d'abord
      if (objectifTouche(profil.objectifs, a.matiereId, groupe)) s += 24; // objectifs
      if (profil.favorites.includes(a.matiereId)) s += 16;             // plaisir = régularité
      if (a.type === "capsule") s += 6;                                // formats courts
      if (recentes.has(a.id)) s -= 70;                                 // variété
      s += rnd() * 22;
      return { a, s };
    })
    .sort((x, y) => y.s - x.s);

  /* Diversité : matières et types variés */
  const choix: Activite[] = [];
  const matieresPrises = new Set<string>();
  const typesPris = new Set<string>();
  for (const { a } of scores) {
    if (choix.length >= 3) break;
    if (matieresPrises.has(a.matiereId)) continue;
    if (typesPris.has(a.type) && choix.length < 2) continue;
    choix.push(a); matieresPrises.add(a.matiereId); typesPris.add(a.type);
  }
  for (const { a } of scores) { if (choix.length >= 3) break; if (!choix.includes(a)) choix.push(a); }

  return choix.slice(0, 3).map((activite) => ({
    activite,
    fait: hist.some((h) => h.activiteId === activite.id && memeJour(h.date, jour)),
  }));
}

/* ---------------- Défi de la semaine ---------------- */

export function defiHebdo(profil: ProfilParcours, hist: EntreeHistorique[]): Defi {
  const semaine = cleSemaine();
  const existant = charge<Defi | null>(CLES.defi, null);
  if (existant && existant.semaine === semaine) return existant;
  const diff = difficultes(profil, hist).filter((d) => d.statut === "a_renforcer");
  const m1 = diff[0]?.matiereId ?? profil.favorites[0] ?? "mathematiques";
  const m2 = diff[1]?.matiereId ?? profil.favorites[1] ?? "francais";
  const lignes: LigneDefi[] = [
    { label: `3 activités de ${MATIERES.find((m) => m.id === m1)?.nom}`, matiereId: m1, cible: 3 },
    { label: `2 activités de ${MATIERES.find((m) => m.id === m2)?.nom}`, matiereId: m2, cible: 2 },
    { label: "1 capsule de 3 minutes", type: "capsule", cible: 1 },
  ];
  const defi: Defi = { semaine, lignes, fait: false };
  sauve(CLES.defi, defi);
  return defi;
}

export function progressionDefi(defi: Defi, hist: EntreeHistorique[]): { lignes: (LigneDefi & { fait: number })[]; total: number; cible: number; termine: boolean } {
  const semaine = defi.semaine;
  const deLaSemaine = hist.filter((h) => cleSemaine(new Date(h.date)) === semaine);
  const lignes = defi.lignes.map((l) => {
    const fait = deLaSemaine.filter((h) =>
      (l.matiereId ? h.matiereId === l.matiereId : true) && (l.type ? h.type === l.type : true)
    ).length;
    return { ...l, fait: Math.min(fait, l.cible) };
  });
  const total = lignes.reduce((s, l) => s + l.fait, 0);
  const cible = lignes.reduce((s, l) => s + l.cible, 0);
  return { lignes, total, cible, termine: total >= cible };
}

/* ---------------- Badges ---------------- */

export interface DefBadge { id: string; nom: string; description: string; icone: string; teinte: string; }

export const BADGES: DefBadge[] = [
  { id: "premier-pas", nom: "Premier pas", description: "Terminer une première activité", icone: "coche", teinte: "#177a53" },
  { id: "braise", nom: "Braise", description: "3 jours d'apprentissage d'affilée", icone: "flamme", teinte: "#f07f00" },
  { id: "feu-brousse", nom: "Feu de brousse", description: "7 jours d'affilée — impressionnant !", icone: "flamme", teinte: "#dc2626" },
  { id: "griot-nombres", nom: "Griot des nombres", description: "5 activités de mathématiques", icone: "compas", teinte: "#177a53" },
  { id: "chercheur", nom: "Chercheur", description: "5 activités de sciences (PC ou SVT)", icone: "atome", teinte: "#0e7490" },
  { id: "voyageur", nom: "Grand voyageur", description: "5 activités de langues", icone: "bulle", teinte: "#7c3aed" },
  { id: "oeil-lynx", nom: "Œil de lynx", description: "Un quiz réussi à 80 % ou plus", icone: "oeil", teinte: "#b45300" },
  { id: "sans-faute", nom: "Sans faute", description: "100 % à un quiz ou un exercice", icone: "etoile", teinte: "#a16207" },
  { id: "leve-tot", nom: "Lève-tôt", description: "Une activité terminée avant 9 h", icone: "horloge", teinte: "#0369a1" },
  { id: "champion-semaine", nom: "Champion de la semaine", description: "Défi hebdomadaire terminé", icone: "trophee", teinte: "#f07f00" },
  { id: "baobab-fidele", nom: "Baobab fidèle", description: "20 activités terminées au total", icone: "feuille", teinte: "#4d7c0f" },
  { id: "grand-baobab", nom: "Grand Baobab", description: "Atteindre le niveau Grand Baobab", icone: "chemin", teinte: "#0b4632" },
];

const LANGUES = ["francais", "anglais", "allemand", "espagnol"];
const SCIENCES = ["physique", "svt"];

export function evaluerBadges(profil: ProfilParcours, hist: EntreeHistorique[], deja: string[], defiTermine: boolean): string[] {
  const nouveaux: string[] = [];
  const serie = serieJours(hist);
  const compte = (pred: (h: EntreeHistorique) => boolean) => hist.filter(pred).length;
  const verifier = (id: string, ok: boolean) => { if (ok && !deja.includes(id) && !nouveaux.includes(id)) nouveaux.push(id); };

  verifier("premier-pas", hist.length >= 1);
  verifier("braise", serie >= 3);
  verifier("feu-brousse", serie >= 7);
  verifier("griot-nombres", compte((h) => h.matiereId === "mathematiques") >= 5);
  verifier("chercheur", compte((h) => SCIENCES.includes(h.matiereId)) >= 5);
  verifier("voyageur", compte((h) => LANGUES.includes(h.matiereId)) >= 5);
  verifier("oeil-lynx", hist.some((h) => (h.score ?? 0) >= 0.8 && h.score != null && (h.type === "quiz" || h.type === "exercice")));
  verifier("sans-faute", hist.some((h) => h.score === 1 && (h.type === "quiz" || h.type === "exercice")));
  verifier("leve-tot", hist.some((h) => { const hh = new Date(h.date).getHours(); return hh >= 5 && hh < 9; }));
  verifier("champion-semaine", defiTermine);
  verifier("baobab-fidele", hist.length >= 20);
  verifier("grand-baobab", niveauPour(xpTotal(hist)).actuel.nom === "Grand Baobab" || niveauPour(xpTotal(hist)).idx >= 4);
  void profil;
  return nouveaux;
}

/* ---------------- Notifications (utiles, plafonnées) ---------------- */

export function genererNotifs(profil: ProfilParcours, hist: EntreeHistorique[], reglages: Reglages): Notif[] {
  if (!reglages.actif) return [];
  const maintenant = new Date();
  const jour = dateJour(maintenant);
  const heure = maintenant.getHours() + maintenant.getMinutes() / 60;
  const heureCible = parseInt(reglages.heure.split(":")[0], 10) + parseInt(reglages.heure.split(":")[1] || "0", 10) / 60;
  const dejaAujourdhui = charge<{ jour: string; nb: number }>(CLES.dernieresNotifs, { jour, nb: 0 });
  const restantes = Math.max(0, reglages.maxJour - (dejaAujourdhui.jour === jour ? dejaAujourdhui.nb : 0));
  if (restantes <= 0) return [];

  const pas = pasDuJour(profil, hist, jour);
  const nonFaites = pas.filter((p) => !p.fait).length;
  const serie = serieJours(hist);
  const rienAujourdhui = !hist.some((h) => memeJour(h.date, jour));
  const defi = defiHebdo(profil, hist);
  const { termine } = progressionDefi(defi, hist);

  const candidates: Notif[] = [];
  if (rienAujourdhui && heure >= heureCible && nonFaites > 0) {
    candidates.push({ id: "rappel-" + jour, texte: `Il te reste ${nonFaites} pas aujourd'hui, ${profil.prenom} — ${nonFaites * 5} minutes suffisent 💪`, icone: "chemin", date: new Date().toISOString(), lue: false });
  }
  if (rienAujourdhui && serie >= 2 && heure >= heureCible) {
    candidates.push({ id: "serie-" + jour, texte: `Ta série de ${serie} jours t'attend ! Une petite capsule et elle est sauvée 🔥`, icone: "flamme", date: new Date().toISOString(), lue: false });
  }
  if (!termine && defi.semaine === cleSemaine(maintenant) && maintenant.getDay() === 1 && heure >= 8) {
    candidates.push({ id: "defi-" + defi.semaine, texte: "Nouveau défi de la semaine disponible dans ton parcours 🏆", icone: "trophee", date: new Date().toISOString(), lue: false });
  }
  const choisies = candidates.slice(0, restantes);
  if (choisies.length) sauve(CLES.dernieresNotifs, { jour, nb: (dejaAujourdhui.jour === jour ? dejaAujourdhui.nb : 0) + choisies.length });
  return choisies;
}

/* ---------------- Rapport (parents / enseignants) ---------------- */

export interface RapportParcoursData {
  prenom: string; classe: string; serieJours: number; minutes: number; xp: number; niveau: string;
  parMatiere: { nom: string; teinte: string; taux: number; statut: string }[];
  badges: string[]; recentes: { titre: string; date: string; score: number | null }[];
  objectifSemaine: number;
}

export function rapportParcours(profil: ProfilParcours, hist: EntreeHistorique[]): RapportParcoursData {
  const diff = difficultes(profil, hist);
  const actives = diff.filter((d) => hist.some((h) => h.matiereId === d.matiereId) || profil.autoEval[d.matiereId]);
  return {
    prenom: profil.prenom,
    classe: classeLabel(profil.classeId),
    serieJours: serieJours(hist),
    minutes: minutesSemaine(hist, cleSemaine()),
    xp: xpTotal(hist),
    niveau: niveauPour(xpTotal(hist)).actuel.nom,
    parMatiere: (actives.length ? actives : diff.slice(0, 4)).map((d) => {
      const m = MATIERES.find((x) => x.id === d.matiereId);
      return { nom: m?.nom ?? d.matiereId, teinte: m?.teinte ?? "#888", taux: d.taux, statut: d.statut };
    }),
    badges: charge<string[]>(CLES.badges, []),
    recentes: [...hist].reverse().slice(0, 6).map((h) => ({
      titre: CATALOGUE.find((a) => a.id === h.activiteId)?.titre ?? h.activiteId,
      date: new Date(h.date).toLocaleDateString("fr-FR"),
      score: h.score,
    })),
    objectifSemaine: 90,
  };
}
