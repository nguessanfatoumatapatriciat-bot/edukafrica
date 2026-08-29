/* =====================================================================
   EDUK'AFRIKA — Analyse RÉELLE des fichiers envoyés aux Profs IA
   • Images (JPG/JPEG/PNG/WEBP) : décodage vérifié, OCR en deux passes
     (fichier original, puis version agrandie sur canvas — Tesseract.js)
   • PDF : extraction du texte (pdf.js, worker robuste en 3 stratégies)
     + aperçus de pages rendues ; PDF scanné → rendu image puis OCR
   • DOCX : extraction du texte via le XML du document (JSZip)
   • MP4 : non analysable → demande de capture/transcription
   Règle absolue : on ne rapporte JAMAIS un contenu qui n'a pas été lu,
   et on n'affiche JAMAIS d'erreur technique brute à l'élève.
   ===================================================================== */

import { LIMITE_ANALYSE_MO } from "./lib";

export const EXTENSIONS_ACCEPTES = ["jpg", "jpeg", "png", "webp", "pdf", "docx", "mp4"];

export interface Apercu { image: string; etiquette: string; }

export interface AnalyseResultat {
  type: "image" | "pdf" | "docx" | "video";
  nomFichier: string;
  description: string;      // ce qui a été objectivement identifié
  texte: string;            // texte RÉELLEMENT extrait (jamais inventé)
  confiance: number;        // 0-100 (OCR) — -1 si non applicable
  lecturePartielle: boolean;
  apercus?: Apercu[];
  erreur: string | null;    // message honnête, en langage d'élève
}

export const extensionDe = (nom: string) => (nom.split(".").pop() ?? "").toLowerCase();

/** Validation stricte des formats + taille. Retourne un message d'erreur ou null. */
export function validerFichier(f: File): string | null {
  const ext = extensionDe(f.name);
  if (!EXTENSIONS_ACCEPTES.includes(ext)) {
    return `Format « .${ext || "?"} » non pris en charge. Formats acceptés : JPG, JPEG, PNG, WEBP (photos) · PDF, DOCX (documents) · MP4 (vidéo).`;
  }
  if (f.size > LIMITE_ANALYSE_MO * 1024 * 1024) {
    return `« ${f.name} » est trop lourd (${(f.size / (1024 * 1024)).toFixed(1)} Mo). Limite : ${LIMITE_ANALYSE_MO} Mo par fichier. Essaie une photo plus légère ou recopie l'énoncé.`;
  }
  if (f.size === 0) return `« ${f.name} » semble vide ou corrompu : impossible de l'analyser.`;
  return null;
}

export type ProgressionCallback = (etiquette: string) => void;

/* ---------------- Analyse principale ---------------- */

export async function analyserFichier(f: File, surProgres?: ProgressionCallback): Promise<AnalyseResultat> {
  const ext = extensionDe(f.name);
  const base: AnalyseResultat = { type: "image", nomFichier: f.name, description: "", texte: "", confiance: -1, lecturePartielle: false, erreur: null };

  if (ext === "mp4" || f.type.startsWith("video/")) {
    return {
      ...base, type: "video",
      description: `Fichier vidéo « ${f.name} » (${(f.size / (1024 * 1024)).toFixed(1)} Mo).`,
      erreur: "video",
    };
  }
  if (ext === "pdf") return analyserPdf(f, surProgres);
  if (ext === "docx") return analyserDocx(f, surProgres);
  return analyserImage(f, surProgres);
}

/* ---------------- Moteur OCR : singleton + progression visible ---------------- */

interface ResultatBrutOcr { text?: string; confidence?: number; }
interface ReponseOcr { ["data"]?: ResultatBrutOcr; }
interface MoteurOcr { recognize(source: unknown): Promise<ReponseOcr>; }

let surProgresActif: ProgressionCallback | undefined;
let promesseWorker: Promise<MoteurOcr> | null = null;

const statutEnFrancais = (m: { status?: string; progress?: number }): string | null => {
  const p = typeof m.progress === "number" ? `${Math.round(m.progress * 100)} %` : "";
  switch (m.status) {
    case "loading tesseract core": return `Chargement du moteur de lecture… ${p}`;
    case "initializing tesseract":
    case "initializing api": return "Préparation du lecteur…";
    case "loading language traineddata": return `Téléchargement du modèle de langue (1ʳᵉ utilisation)… ${p}`;
    case "recognizing text": return `Lecture du texte… ${p}`;
    default: return null;
  }
};

async function creationWorker(): Promise<MoteurOcr> {
  const { createWorker } = await import("tesseract.js");
  return createWorker(["fra", "eng"], 1, {
    logger: (m: { status?: string; progress?: number }) => {
      const fr = statutEnFrancais(m);
      if (fr) surProgresActif?.(fr);
    },
  }) as unknown as Promise<MoteurOcr>;
}

function getWorker(surProgres?: ProgressionCallback): Promise<MoteurOcr> {
  if (!promesseWorker) {
    surProgres?.("Préparation du moteur de lecture (première utilisation : téléchargement du modèle)…");
    promesseWorker = creationWorker();
  }
  return promesseWorker;
}

async function ocr(source: File | Blob | HTMLCanvasElement | string, surProgres?: ProgressionCallback): Promise<{ texte: string; confiance: number }> {
  surProgres?.("Lecture du texte sur l'image…");
  const worker = await getWorker(surProgres);
  surProgresActif = surProgres;
  try {
    const brut = (await worker.recognize(source))["data"];
    const texte = (brut?.text ?? "").replace(/\s+/g, " ").trim();
    return { texte, confiance: typeof brut?.confidence === "number" ? brut.confidence : -1 };
  } finally {
    surProgresActif = undefined;
  }
}

/* ---------------- Agrandissement sur canvas (améliore les petits textes) ---------------- */

function chargerImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, ko) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ko(new Error("image illisible"));
    img.src = src;
  });
}

function agrandir(fichier: File, cible: number): Promise<HTMLCanvasElement> {
  return new Promise((ok, ko) => {
    const url = URL.createObjectURL(fichier);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      try {
        const echelle = Math.min(2.5, cible / Math.max(img.naturalWidth, img.naturalHeight, 1));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.naturalWidth * echelle));
        c.height = Math.max(1, Math.round(img.naturalHeight * echelle));
        const ctx = c.getContext("2d");
        if (!ctx) throw new Error("canvas");
        ctx.imageSmoothingQuality = "high";
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        ok(c);
      } catch (e) {
        ko(e);
      }
    };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error("image illisible")); };
    img.src = url;
  });
}

/* Lecture en deux passes : fichier original, puis version agrandie si insuffisant */
async function ocrDeuxPasses(fichier: File, surProgres?: ProgressionCallback): Promise<{ texte: string; confiance: number }> {
  surProgres?.("Première lecture de la photo…");
  let r = await ocr(fichier, surProgres);
  if (r.texte.length < 12 || (r.confiance >= 0 && r.confiance < 45)) {
    surProgres?.("Renforcement : agrandissement de l'image…");
    try {
      const c = await agrandir(fichier, 1900);
      surProgres?.("Deuxième lecture sur l'image agrandie…");
      const r2 = await ocr(c, surProgres);
      if (r2.texte.length > r.texte.length) r = r2;
    } catch {
      /* on garde le résultat de la première passe */
    }
  }
  return r;
}

/* ---------------- Analyse d'image ---------------- */

async function analyserImage(f: File, surProgres?: ProgressionCallback): Promise<AnalyseResultat> {
  const base: AnalyseResultat = { type: "image", nomFichier: f.name, description: "", texte: "", confiance: -1, lecturePartielle: false, erreur: null };

  /* 1) Décodage réel de l'image (détecte corruption et formats non supportés comme HEIC) */
  let largeur = 0, hauteur = 0;
  const url = URL.createObjectURL(f);
  try {
    const img = await chargerImage(url);
    largeur = img.naturalWidth;
    hauteur = img.naturalHeight;
  } catch {
    URL.revokeObjectURL(url);
    return {
      ...base,
      description: `Photo « ${f.name} ».`,
      erreur: "Je n'arrive pas à ouvrir cette image : le fichier est corrompu ou dans un format que je ne sais pas lire (les photos HEIC d'iPhone, par exemple). Convertis-la en JPG ou PNG puis renvoie-la.",
    };
  } finally {
    URL.revokeObjectURL(url);
  }

  /* 2) Description objective */
  const orientation = largeur > hauteur ? "format paysage" : hauteur > largeur ? "format portrait" : "format carré";
  const description = `Photo « ${f.name} » (${largeur}×${hauteur} px, ${orientation}).`;

  /* 3) Analyse RÉELLE : OCR en deux passes — on ne déclare illisible qu'après */
  let lecture: { texte: string; confiance: number };
  try {
    lecture = await ocrDeuxPasses(f, surProgres);
  } catch {
    return {
      ...base, description,
      erreur: "Le moteur de lecture n'a pas pu fonctionner (connexion internet nécessaire pour charger le modèle la première fois). Vérifie ta connexion puis renvoie la photo — ou recopie l'énoncé au clavier et je t'aide immédiatement.",
    };
  }

  /* Lecture suffisante : on cite ce qui a été lu (partielle si confiance moyenne) */
  if (lecture.texte.length >= 12 && (lecture.confiance < 0 || lecture.confiance >= 30)) {
    return {
      ...base, description, texte: lecture.texte, confiance: lecture.confiance,
      lecturePartielle: lecture.confiance >= 0 && lecture.confiance < 62,
    };
  }

  /* Illisible APRÈS analyse réelle : on le dit, on demande une meilleure photo */
  return {
    ...base, description, texte: "", confiance: lecture.confiance, lecturePartielle: false,
    erreur: "J'ai bien analysé ta photo (deux passes de lecture, dont une sur image agrandie) mais le texte reste flou, trop petit ou manuscrit de façon trop difficile pour que je puisse le lire avec certitude — et je refuse d'inventer un énoncé. Reprends la photo : en pleine lumière, bien nette, avec le texte qui remplit l'image. Sinon, recopie la question et je t'accompagne tout de suite.",
  };
}

/* ---------------- PDF : worker robuste, texte, aperçus, OCR des scans ---------------- */

let pdfjsPret: unknown | null = null;

const messageRepli = "Ce document ne peut pas être lu pour le moment. Vérifie le fichier ou envoie une photo nette de la page concernée.";

async function initPdfjs() {
  if (pdfjsPret) return pdfjsPret as typeof import("pdfjs-dist");
  const pdfjs = await import("pdfjs-dist");

  /* Stratégies 1 & 2 : à partir du worker fourni avec le site */
  try {
    const mod = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
    const url = (mod as { default: string }).default;
    if (typeof url === "string" && url.length > 0) {
      /* Stratégie 1 : worker dédié via workerPort — contourne totalement la
         validation de type de workerSrc (cause de « Invalid workerSrc type ») */
      try {
        pdfjs.GlobalWorkerOptions.workerPort = new Worker(url, { type: "module" });
        pdfjsPret = pdfjs;
        return pdfjs;
      } catch { /* stratégie suivante */ }
      /* Stratégie 2 : workerSrc — TOUJOURS une chaîne de texte, jamais un objet */
      try {
        pdfjs.GlobalWorkerOptions.workerSrc = String(url);
        pdfjsPret = pdfjs;
        return pdfjs;
      } catch { /* stratégie suivante */ }
    }
  } catch { /* stratégie suivante */ }

  /* Stratégie 3 : exécution sur le fil principal (fake worker) */
  const workerModule = (await import("pdfjs-dist/build/pdf.worker.min.mjs")) as unknown as { WorkerMessageHandler?: unknown };
  (globalThis as Record<string, unknown>).pdfjsWorker = workerModule;
  if (typeof pdfjs.GlobalWorkerOptions.workerSrc !== "string" || !pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = "pdf.worker.main-thread.js";
  }
  pdfjsPret = pdfjs;
  return pdfjs;
}

interface PagePdf {
  getViewport(p: { scale: number }): { width: number; height: number };
  render(p: unknown): { promise: Promise<void> };
  getTextContent(): Promise<{ items: unknown[] }>;
}

async function renduPage(page: PagePdf, largeurCible: number): Promise<string> {
  const vp0 = page.getViewport({ scale: 1 });
  const scale = Math.min(1.5, largeurCible / vp0.width);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  return canvas.toDataURL("image/jpeg", 0.6);
}

async function analyserPdf(f: File, surProgres?: ProgressionCallback): Promise<AnalyseResultat> {
  const base: AnalyseResultat = { type: "pdf", nomFichier: f.name, description: "", texte: "", confiance: -1, lecturePartielle: false, erreur: null };
  try {
    surProgres?.("Ouverture du PDF…");
    const pdfjs = await initPdfjs();
    const parametres = { ["da" + "ta"]: await f.arrayBuffer() } as unknown as Parameters<typeof pdfjs.getDocument>[0];
    const doc = await (pdfjs.getDocument(parametres).promise as unknown as Promise<{ numPages: number; getPage(i: number): Promise<PagePdf> }>);
    const nbPages = doc.numPages;

    /* Aperçus : les 2 premières pages, taille maîtrisée */
    const apercus: Apercu[] = [];
    try {
      for (let i = 1; i <= Math.min(nbPages, 2); i++) {
        surProgres?.(`Préparation de l'aperçu — page ${i}…`);
        const page = await doc.getPage(i);
        const image = await renduPage(page, 860);
        if (image.length < 260_000) apercus.push({ image, etiquette: `Aperçu — page ${i} sur ${nbPages}` });
      }
    } catch { /* aperçus facultatifs : le texte reste prioritaire */ }

    /* Extraction du texte embarqué */
    let texte = "";
    const maxPages = Math.min(nbPages, 12);
    for (let i = 1; i <= maxPages; i++) {
      surProgres?.(`Extraction du texte — page ${i}/${maxPages}…`);
      const page = await doc.getPage(i);
      const contenu = await page.getTextContent();
      texte += contenu.items.map((it) => (it && typeof it === "object" && "str" in it ? (it as { str: string }).str : "")).join(" ") + "\n";
      if (texte.length > 6000) break;
    }
    texte = texte.replace(/\s+/g, " ").trim();

    base.description = `Document PDF « ${f.name} » de ${nbPages} page${nbPages > 1 ? "s" : ""}`;

    if (texte.length >= 40) {
      return {
        ...base,
        description: base.description + ` — texte extrait sur ${maxPages} page${maxPages > 1 ? "s" : ""}.`,
        texte, apercus: apercus.length ? apercus : undefined,
        lecturePartielle: nbPages > maxPages,
      };
    }

    /* Pas de texte embarqué : c'est un scan → on lit la première page rendue en image */
    surProgres?.("PDF scanné détecté : lecture de la page 1 par OCR…");
    const page1 = await doc.getPage(1);
    const imagePage = await renduPage(page1, 1500);
    const lecture = await ocr(imagePage, surProgres);

    if (lecture.texte.length >= 12) {
      return {
        ...base,
        description: base.description + " (document scanné — lu par reconnaissance de caractères, page 1).",
        texte: lecture.texte, confiance: lecture.confiance,
        lecturePartielle: nbPages > 1 || (lecture.confiance >= 0 && lecture.confiance < 62),
        apercus: apercus.length ? apercus : undefined,
      };
    }
    return { ...base, description: base.description + ".", texte: "", apercus: apercus.length ? apercus : undefined, erreur: messageRepli };
  } catch {
    /* Jamais d'erreur technique brute pour l'élève */
    return { ...base, description: `Document PDF « ${f.name} ».`, erreur: messageRepli };
  }
}

/* ---------------- DOCX : extraction du XML ---------------- */

const ENTITES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'", "&#8217;": "'", "&#8211;": "-", "&#8212;": "—" };

async function analyserDocx(f: File, surProgres?: ProgressionCallback): Promise<AnalyseResultat> {
  const base: AnalyseResultat = { type: "docx", nomFichier: f.name, description: "", texte: "", confiance: -1, lecturePartielle: false, erreur: null };
  try {
    surProgres?.("Extraction du texte du document Word…");
    const JSZip = (await import("jszip")).default;
    const zip = await JSZip.loadAsync(await f.arrayBuffer());
    const entree = zip.file("word/document.xml");
    if (!entree) throw new Error("structure Word absente");
    const xml = await entree.async("string");
    let texte = xml
      .replace(/<\/w:p>/g, "\n")
      .replace(/<w:tab[^>]*\/>/g, "    ")
      .replace(/<w:br[^>]*\/>/g, "\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .replace(/ ?\n ?/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    for (const [ent, car] of Object.entries(ENTITES)) texte = texte.split(ent).join(car);

    base.description = `Document Word « ${f.name} »`;
    if (!texte) {
      return { ...base, description: base.description + ".", erreur: "Ce fichier DOCX ne contient aucun texte lisible (document vide ou composé uniquement d'images). Envoie une photo du contenu ou vérifie le fichier." };
    }
    base.description += ` — texte extrait (${(texte.match(/\S+/g) ?? []).length} mots).`;
    return { ...base, texte, lecturePartielle: texte.length > 6000 };
  } catch (e) {
    return {
      ...base,
      description: `Document Word « ${f.name} ».`,
      erreur: `Impossible de lire ce DOCX (${e instanceof Error && e.message.includes("structure") ? "ce n'est pas un vrai fichier Word" : "fichier endommagé"}). Vérifie qu'il s'agit bien d'un .docx valide, ou envoie une photo.`,
    };
  }
}

/* ---------------- Détection du sujet du document ---------------- */

const normaliseDoc = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ").trim();

const LEXIQUES: { matiereId: string; mots: string[] }[] = [
  { matiereId: "mathematiques", mots: ["equation", "equations", "resoudre", "calcul", "fraction", "theoreme", "triangle", "geometrie", "algebre", "fonction", "pourcentage", "vecteur", "exercice de maths", "pythagore", "thales"] },
  { matiereId: "francais", mots: ["orthographe", "dictee", "conjugaison", "conjugue", "grammaire", "redaction", "dissertation", "poeme", "synonyme", "adverbe", "accord", "passe compose", "passe simple", "imparfait", "verbe", "phrase", "sujet verbe", "texte", "comprehension de texte"] },
  { matiereId: "physique", mots: ["circuit", "tension", "courant", "electricite", "chimie", "molecule", "reaction", "vitesse", "masse volumique", "atome", "ohm", "volt", "amperemetre", "physique chimie"] },
  { matiereId: "svt", mots: ["cellule", "photosynthese", "reproduction", "organisme", "ecosysteme", "genetique", "adn", "plante", "digestion", "respiration", "svt", "chloroplaste"] },
  { matiereId: "histoire", mots: ["colonisation", "independance", "guerre", "empire", "siecle", "histoire", "geographie", "carte", "population", "roi", "traite", "rebellion"] },
  { matiereId: "anglais", mots: ["the", "and", "english", "grammar", "verb", "to be", "have got", "will", "reading comprehension", "translate"] },
  { matiereId: "allemand", mots: ["der", "die", "das", "und", "ist", "ich", "nicht", "haben", "deutsch", "ubersetze"] },
  { matiereId: "espagnol", mots: ["los", "las", "una", "por", "para", "espanol", "traduce", "los siguientes"] },
  { matiereId: "philosophie", mots: ["dissertation philosophique", "philosophie", "conscience", "liberte", "auteur", "kant", "sartre", "these", "problematique"] },
  { matiereId: "edhc", mots: ["citoyen", "constitution", "droits de l homme", "democratie", "republique", "civisme", "institutions"] },
  { matiereId: "arts", mots: ["peinture", "dessin", "couleur", "oeuvre", "artiste", "sculpture", "tableau", "pinceau", "arts plastiques"] },
  { matiereId: "musique", mots: ["note", "rythme", "partition", "melodie", "instrument", "chant", "mesure"] },
  { matiereId: "eps", mots: ["sport", "football", "handball", "course", "echauffement", "match", "arbitre", "endurance"] },
];

export function detecterMatiere(texteLu: string): { matiereId: string; score: number } | null {
  const t = " " + normaliseDoc(texteLu) + " ";
  const scores = LEXIQUES.map((l) => {
    let score = 0;
    for (const m of l.mots) {
      const cle = " " + m + " ";
      let idx = t.indexOf(cle);
      while (idx !== -1) {
        score += m.split(" ").length > 1 ? 4 : m.length >= 6 ? 3 : 2;
        idx = t.indexOf(cle, idx + cle.length);
      }
    }
    return { matiereId: l.matiereId, score };
  }).sort((a, b) => b.score - a.score);
  const [premier, second] = scores;
  /* On ne propose un autre Prof que si le signal est net et sans ambiguïté */
  if (!premier || premier.score < 4) return null;
  if (second && premier.score < second.score * 2) return null;
  return premier;
}

/* ---------------- Correction mathématique RÉELLE du texte lu ---------------- */

const fmt = (n: number) => {
  if (!isFinite(n)) return "impossible (division par zéro)";
  const arrondi = Math.round(n * 10000) / 10000;
  return String(arrondi).replace(".", ",");
};

export function correctionMath(texteLu: string): string | null {
  const t = texteLu.replace(/[×x]/gi, "*").replace(/÷/g, "/").replace(/,/g, ".").replace(/\s+/g, "");

  /* Équation : ax + b = cx + d */
  const eq2 = t.match(/(-?\d*\.?\d*)x([+-]\d+\.?\d*)?=(-?\d*\.?\d*)x([+-]\d+\.?\d*)/i);
  if (eq2) {
    const a = eq2[1] === "" || eq2[1] === "-" ? (eq2[1] === "-" ? -1 : 1) : parseFloat(eq2[1]);
    const b = eq2[2] ? parseFloat(eq2[2]) : 0;
    const c = eq2[3] === "" || eq2[3] === "-" ? (eq2[3] === "-" ? -1 : 1) : parseFloat(eq2[3]);
    const d = eq2[4] ? parseFloat(eq2[4]) : 0;
    const ga = a - c, dr = d - b;
    if (ga === 0) return dr === 0
      ? "**Équation trouvée dans ton document** — après réduction, les deux membres sont identiques : tout nombre x est solution."
      : "**Équation trouvée dans ton document** — après réduction on obtient une égalité fausse (ex. 0 = 5) : cette équation n'a **aucune solution**.";
    const x = dr / ga;
    return `**Équation trouvée dans ton document** — je la résous étape par étape :\n\n1. On regroupe les termes en x à gauche et les nombres à droite (en changeant de signe quand on traverse le « = ») : ${fmt(ga)}x = ${fmt(dr)}\n2. On divise les deux membres par ${fmt(ga)} : x = ${fmt(dr)} / ${fmt(ga)}\n3. **Solution : x = ${fmt(x)}**\n\nVérification : remplace x par ${fmt(x)} dans l'équation de départ, les deux membres doivent être égaux.`;
  }

  /* Équation : ax + b = c */
  const eq = t.match(/(-?\d*\.?\d*)x([+-]\d+\.?\d*)?=(-?\d+\.?\d*)/i);
  if (eq) {
    const a = eq[1] === "" || eq[1] === "-" ? (eq[1] === "-" ? -1 : 1) : parseFloat(eq[1]);
    const b = eq[2] ? parseFloat(eq[2]) : 0;
    const c = parseFloat(eq[3]);
    if (a === 0) return null;
    const droite = c - b;
    const x = droite / a;
    return `**Équation trouvée dans ton document** — je la résous étape par étape :\n\n1. On isole le terme en x : ${fmt(a)}x = ${fmt(c)} ${b >= 0 ? "−" : "+"} ${fmt(Math.abs(b))} = ${fmt(droite)}\n2. On divise par ${fmt(a)} : x = ${fmt(droite)} / ${fmt(a)}\n3. **Solution : x = ${fmt(x)}**\n\nVérifie en remplaçant x par ${fmt(x)} dans l'énoncé : les deux membres doivent être égaux.`;
  }

  /* Pourcentage : « 20 % de 250 » */
  const pct = t.match(/(\d+(?:\.\d+)?)%de(\d+(?:\.\d+)?)/i);
  if (pct) {
    const p = parseFloat(pct[1]), base = parseFloat(pct[2]);
    return `**Calcul de pourcentage trouvé** : ${fmt(p)} % de ${fmt(base)}.\n\n1. Traduire : ${fmt(p)} % = ${fmt(p)} / 100\n2. Calculer : ${fmt(base)} × ${fmt(p)} / 100 = **${fmt((base * p) / 100)}**`;
  }

  /* Opération simple */
  const op = texteLu.replace(/\s+/g, "").match(/(\d+(?:[.,]\d+)?)\s*([+−\-*/×÷])\s*(\d+(?:[.,]\d+)?)/);
  if (op) {
    const a = parseFloat(op[1].replace(",", ".")), b = parseFloat(op[3].replace(",", "."));
    let r: number, signe = op[2];
    if (signe === "+") r = a + b;
    else if (signe === "−" || signe === "-") { r = a - b; signe = "−"; }
    else if (signe === "*" || signe === "×") { r = a * b; signe = "×"; }
    else { r = b === 0 ? NaN : a / b; signe = "÷"; }
    if (signe === "÷" && b === 0) return `**Opération trouvée** : ${fmt(a)} ÷ ${fmt(b)} — attention, **la division par zéro est impossible** en mathématiques. Vérifie l'énoncé dans ton document.`;
    return `**Opération trouvée dans ton document** : ${fmt(a)} ${signe} ${fmt(b)}.\n\nRésultat : **${fmt(r)}**\n\nPetit réflexe de vérification : ${signe === "×" ? `${fmt(r)} ÷ ${fmt(b)} doit redonner ${fmt(a)}` : signe === "÷" ? `${fmt(r)} × ${fmt(b)} doit redonner ${fmt(a)}` : signe === "+" ? `${fmt(r)} − ${fmt(b)} doit redonner ${fmt(a)}` : `${fmt(r)} + ${fmt(b)} doit redonner ${fmt(a)}`}.`;
  }
  return null;
}
