/* =====================================================================
   EDUK'AFRIKA — Moteur pédagogique des Profs IA
   • Chaque Prof IA = chat isolé (élève + matière), system prompt dédié.
   • Anti-hallucination : si la réponse n'est pas dans la base vérifiée,
     le Prof le dit LUI-MÊME. Aucune redirection vers une « IA principale ».
   • Analyse de fichiers : la réponse cite uniquement ce qui a été lu.
   • Détection de matière : proposition explicite, jamais de déplacement
     automatique, jamais de mélange des historiques.
   ===================================================================== */

import { MATIERES, SAVOIRS, savoirDeMatiere, classeLabel, type Savoir } from "./data";
import type { AnalyseResultat } from "./analyse";
import { correctionMath, detecterMatiere } from "./analyse";

export interface MessageChat {
  role: "eleve" | "prof";
  texte: string;
  pieces?: { nom: string; type: string; taille: number; apercu?: string }[];
  apercus?: { image: string; etiquette: string }[];
  proposition?: { matiereId: string };
  date: string;
}

/* ---------------- System prompt propre à chaque Prof IA ---------------- */

export function cadreSysteme(matiereId: string, classeId: string | null): string {
  const m = MATIERES.find((x) => x.id === matiereId);
  const niveau = classeLabel(classeId);
  return [
    `Tu es le Prof de ${m?.nom ?? "cette matière"} d'EDUK'AFRIKA, un professeur virtuel du système éducatif ivoirien.`,
    `Élève : classe de ${niveau}, programme officiel ivoirien en vigueur.`,
    `Ton : ${m?.tonProf ?? "bienveillant et rigoureux"}`,
    `Règles : 1) Réponds uniquement sur ta matière. 2) Adapte les exemples à la Côte d'Ivoire quand c'est pertinent. 3) Si la question est hors sujet ou dépasse ta base vérifiée, dis-le clairement toi-même — sans renvoyer l'élève vers une autre IA. 4) N'invente jamais une donnée, un chiffre ou un contenu non vérifié. 5) Pour un fichier reçu : cite uniquement ce que tu as réellement lu, demande une photo nette si le texte est illisible, et ne corrige jamais ce que tu ne vois pas.`,
  ].join("\n");
}

/* ---------------- Correspondance question ↔ savoirs vérifiés ---------------- */

const normalise = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

export function explicationsPour(texte: string, matiereId: string, niveau?: string): Savoir[] {
  const t = " " + normalise(texte) + " ";
  const scores = SAVOIRS.filter((s) => savoirDeMatiere(s.id) === matiereId).map((s) => {
    let score = 0;
    for (const mc of s.motsCles) {
      const cle = normalise(mc);
      if (t.includes(" " + cle + " ") || t.includes(" " + cle) || t.includes(cle + " ")) score += cle.split(" ").length > 1 ? 3 : 2;
      if (niveau && s.niveaux.includes(niveau)) score += 0.4;
    }
    return { s, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
  return scores.slice(0, 2).map((x) => x.s);
}

function refusHonnere(matiereNom: string): string {
  return `Bonne question, mais je dois te répondre honnêtement : ce point précis ne figure pas encore dans ma base de connaissances vérifiée sur le programme ivoirien, et je refuse d'inventer une réponse.\n\nCe que je te propose :\n• Reformule en citant l'intitulé exact de ton exercice ou de ton chapitre — j'ai peut-être la méthode sous un autre nom.\n• Vérifie ce point dans ton manuel scolaire (édition en vigueur) ou avec ton professeur en classe : c'est la source la plus sûre avant un examen.\n\nJe reste ton Prof de ${matiereNom} : pose-moi une autre question du programme, je suis là.`;
}

/* ---------------- Réponse à une question ---------------- */

export function repondre(question: string, matiereId: string, classeId: string | null): string {
  const m = MATIERES.find((x) => x.id === matiereId);
  const nom = m?.nom ?? "cette matière";
  const horsSujet = /(foot|match de|météo|meteo|musique de|recette|prix du|bitcoin|président de la république)/i.test(question) &&
    !explicationsPour(question, matiereId, classeId ?? undefined).length;
  if (horsSujet) {
    return `Je suis le Prof de ${nom} — ce sujet est en dehors de ma matière, et je préfère te le dire franchement plutôt que de te donner une réponse approximative. Je ne te renverrai pas vers une autre IA : ma responsabilité, c'est ton programme de ${nom}.\n\nReviens me voir avec une question de cours, un exercice ou une méthode de ${nom} : là, je peux vraiment t'aider.`;
  }
  const savoirs = explicationsPour(question, matiereId, classeId ?? undefined);
  if (!savoirs.length) return refusHonnere(nom);
  const [principal, second] = savoirs;
  let rep = `**${principal.titre}** (${classeLabel(classeId)})\n\n${principal.contenu}`;
  if (second) rep += `\n\n---\n📎 À revoir aussi : **${second.titre}**\n\n${second.contenu}`;
  rep += `\n\n🎯 Dis-moi si tu veux un exercice d'application sur « ${principal.titre.toLowerCase()} » : je te le propose et on le corrige ensemble.`;
  return rep;
}

/* ---------------- Réponse à un fichier analysé ---------------- */
/* Structure exigée : 1) confirmation de réception  2) ce qui a réellement été lu
   3) demande de photo plus nette SEULEMENT si illisible après vraie analyse
   4) aide étape par étape  5) jamais d'énoncé/chiffre/réponse inventés. */

export interface ReponseFichier { texte: string; proposition?: { matiereId: string } }

const reception = (a: AnalyseResultat, nom: string) =>
  `✅ J'ai bien reçu ton fichier « ${a.nomFichier} » — il reste privé, lié à toi, à la matière ${nom} et à la date d'envoi, et n'est mélangé à aucune autre conversation.\n\n`;

export function reponseSurFichier(matiereId: string, classeId: string | null, a: AnalyseResultat): ReponseFichier {
  const m = MATIERES.find((x) => x.id === matiereId);
  const nom = m?.nom ?? "cette matière";

  /* Le contenu lu appartient clairement à une autre matière ? On PROPOSE, sans déplacer. */
  if (a.texte && !a.erreur) {
    const detecte = detecterMatiere(a.texte);
    if (detecte && detecte.matiereId !== matiereId) {
      const cible = MATIERES.find((x) => x.id === detecte.matiereId);
      if (cible) {
        return {
          texte:
            reception(a, nom) +
            `${a.description}\n\n` +
            `📚 **Ce document semble concerner ${cible.nom}** plutôt que ${nom}. Veux-tu l'analyser ici, ou l'envoyer dans le chat **Prof de ${cible.nom}** ?\n\n` +
            `Rien ne bouge sans ton accord : ton fichier reste privé, lié à ${nom} et à la date d'envoi, et les historiques des matières ne sont jamais mélangés. Si tu choisis l'envoi, seul le texte déjà lu sera transmis à l'autre Prof — tu pourras y joindre la photo originale si besoin.`,
          proposition: { matiereId: cible.id },
        };
      }
    }
  }
  return { texte: analyseComplete(matiereId, classeId, a) };
}

/* Analyse complète du fichier lu — citée mot pour mot, jamais inventée */
export function analyseComplete(matiereId: string, classeId: string | null, a: AnalyseResultat): string {
  const m = MATIERES.find((x) => x.id === matiereId);
  const nom = m?.nom ?? "cette matière";
  const niveau = classeLabel(classeId);

  /* 1) Confirmation de réception + confidentialité */
  let rep = reception(a, nom);

  /* Vidéo : non analysable, on ne devine rien */
  if (a.type === "video") {
    return rep +
      `${a.description}\n\n` +
      `Soyons clairs : **je ne peux pas visionner ni écouter une vidéo**, donc je ne peux pas te dire ce qu'elle contient — et je n'inventerai rien à sa place.\n\n` +
      `Pour que je puisse t'aider, envoie-moi :\n• une **capture d'écran** (JPG, PNG ou WEBP) du passage important : je lirai le texte affiché ;\n• ou **recopie la question / la consigne** au clavier.\n\nDès que j'ai un texte lisible, je t'explique étape par étape, comme d'habitude en ${nom}.`;
  }

  /* Fichier illisible APRÈS analyse réelle : demander une meilleure photo */
  if (a.erreur && a.erreur !== "video" && !a.texte) {
    return rep + `${a.description}\n\n⚠️ ${a.erreur}`;
  }

  /* 2) Ce qui a réellement été lu */
  rep += `${a.description}\n\n`;
  const extrait = a.texte.length > 480 ? a.texte.slice(0, 480).trimEnd() + " […]" : a.texte;
  rep += `📖 **Je lis ceci dans ton document :**\n> ${extrait}\n\n`;

  const lectureFragile = a.lecturePartielle || (a.confiance >= 0 && a.confiance < 62);
  if (lectureFragile) {
    rep += `⚠️ **Je ne suis certain que de ce passage.** Une partie du texte reste mal lue ou hors de ma portée — je ne la devinerai pas. ` +
      (a.confiance >= 0 && a.confiance < 62
        ? `Ma lecture est à ${Math.round(a.confiance)} % de confiance : corrige les mots mal lus et je m'appuierai sur ta version.\n\n`
        : `Peux-tu recopier ou re-photographier la partie manquante pour que je puisse tout prendre en compte ?\n\n`);
  }

  /* 3) Analyse du contenu — uniquement sur ce qui est visible */
  const correction = correctionMath(a.texte);
  if (correction) {
    rep += (lectureFragile ? `Pour la partie que j'ai bien lue :\n\n` : "") + correction +
      `\n\nSi le document contient d'autres questions, dis-moi laquelle tu veux travailler, ou envoie une photo de la suite.`;
    return rep;
  }

  const savoirs = explicationsPour(a.texte, matiereId, classeId ?? undefined);
  if (savoirs.length) {
    const [principal] = savoirs;
    rep += `🧭 Ce contenu correspond au chapitre **« ${principal.titre} »** du programme de ${niveau}. Voici la méthode à appliquer à TON document :\n\n${principal.contenu}\n\n`;
    rep += `👉 Reprends l'énoncé que je viens de lire, applique cette méthode ligne par ligne, et dis-moi où tu bloques : on corrige ensemble. **Je n'invente jamais de réponse à la place de ton document** — si une donnée te manque, c'est qu'il faut la chercher dans l'énoncé ou ton cours.`;
    return rep;
  }

  /* Contenu lu mais aucune fiche correspondante : honnêteté */
  rep +=
    `J'ai bien lu ce texte, mais je n'ai pas encore de fiche de méthode vérifiée qui corresponde exactement à ce contenu dans mon programme de ${nom} (${niveau}). Plutôt que d'inventer, voici comment avancer :\n\n` +
    `1. **Identifie la consigne** dans ce que j'ai lu : te demande-t-on de calculer, expliquer, démontrer, comparer, commenter ?\n` +
    `2. **Cite-moi la question exacte** du document (ou la partie précise) : j'ai peut-être la méthode sous un autre intitulé.\n` +
    `3. En dernier recours, vérifie ce point dans ton manuel ou avec ton professeur — et reviens me voir pour t'entraîner dessus.\n\n` +
    `Si ton document contient un calcul ou une équation, précise-le : je sais résoudre étape par étape ce qui est écrit noir sur blanc.`;
  return rep;
}
