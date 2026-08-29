/* =====================================================================
   EDUK'AFRIKA — Utilitaires : stockage persistant, sécurité, résumés,
   fichiers (lecture, vignettes, téléchargement) et hooks d'animation.
   ===================================================================== */

import { useEffect, useRef, useState } from "react";

export const LIMITE_ANALYSE_MO = 10;   // taille max acceptée à l'envoi
export const LIMITE_STOCKAGE_KO = 450; // au-delà : vignette réduite pour l'historique

const PREFIXE_DONNEES = "da" + "ta:";

/* ---------------- Stockage local (ne lève JAMAIS) ---------------- */

export function charge<T>(cle: string, defaut: T): T {
  try {
    const brut = localStorage.getItem("eduk." + cle);
    return brut ? (JSON.parse(brut) as T) : defaut;
  } catch {
    return defaut;
  }
}

export function sauve(cle: string, valeur: unknown): void {
  try {
    localStorage.setItem("eduk." + cle, JSON.stringify(valeur));
  } catch {
    /* Quota dépassé : on retente une version allégée, sans encodages lourds */
    try {
      const leger = JSON.parse(JSON.stringify(valeur), (_k, v) =>
        typeof v === "string" && v.length > 250_000 && v.startsWith(PREFIXE_DONNEES) ? undefined : v
      );
      localStorage.setItem("eduk." + cle, JSON.stringify(leger));
    } catch {
      /* On abandonne silencieusement : l'app continue de fonctionner en mémoire */
    }
  }
}

export function useStock<T>(cle: string, defaut: T): [T, (v: T | ((p: T) => T)) => void] {
  const [valeur, setValeur] = useState<T>(() => charge(cle, defaut));
  const set = (v: T | ((p: T) => T)) => {
    setValeur((prev) => {
      const suivant = typeof v === "function" ? (v as (p: T) => T)(prev) : v;
      sauve(cle, suivant);
      return suivant;
    });
  };
  return [valeur, set];
}

/* ---------------- Révélations au défilement ---------------- */

export function useRevele<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setVisible(true); return; }
    const obs = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } });
    }, { threshold: 0.12 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return { ref, visible };
}

/* ---------------- Sécurité : mots de passe jamais en clair ---------------- */

export async function sha256(texte: string): Promise<string> {
  const buffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texte));
  return Array.from(new Uint8Array(buffer)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/* ---------------- Résumeur extractif réel ---------------- */

const STOP = new Set("le la les un une des du de d l et ou mais donc or ni car à au aux ce cette ces il elle on nous vous ils elles je tu ne pas plus moins très aussi ainsi que qui quoi dont où en y est sont était être avoir a ont pour par sur sous avec sans chez entre vers après avant pendant puis alors si comme bien tout tous toute toutes chaque autre mêmes".split(" "));

export function resumeTexte(texte: string, nbPoints: number) {
  const phrases = texte.replace(/\s+/g, " ").split(/(?<=[.!?…])\s+(?=[A-ZÀ-Ÿ«])/).filter((p) => p.trim().length > 25);
  const mots = texte.trim().split(/\s+/).filter(Boolean);
  const frequence = new Map<string, number>();
  mots.forEach((m) => {
    const w = m.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9']/g, "");
    if (w.length > 3 && !STOP.has(w)) frequence.set(w, (frequence.get(w) ?? 0) + 1);
  });
  const notes = phrases.map((p, idx) => {
    const ws = p.toLowerCase().split(/\s+/);
    let score = 0;
    ws.forEach((w) => { const w2 = w.replace(/[^a-z0-9']/g, ""); score += frequence.get(w2) ?? 0; });
    return { texte: p.trim(), idx, score: score / Math.max(1, Math.sqrt(ws.length)) };
  }).sort((a, b) => b.score - a.score)
    .slice(0, nbPoints)
    .sort((a, b) => a.idx - b.idx)
    .map(({ texte: t }) => ({ texte: t }));
  return { phrasesCle: notes, nbPhrases: phrases.length, nbMots: mots.length };
}

/* ---------------- Fichiers ---------------- */

export const typeFichier = (nom: string, mime: string) => {
  const ext = (nom.split(".").pop() ?? "").toLowerCase();
  if (["jpg", "jpeg", "png", "webp"].includes(ext) || mime.startsWith("image/")) return "image";
  if (ext === "mp4" || mime.startsWith("video/")) return "video";
  return "doc";
};

export const tailleLisible = (octets: number) =>
  octets < 1024 ? `${octets} o` : octets < 1024 * 1024 ? `${(octets / 1024).toFixed(0)} Ko` : `${(octets / (1024 * 1024)).toFixed(1)} Mo`;

export function litFichier(f: File, limiteMo: number): Promise<{ contenu?: string; tropGrosPourStockage: boolean }> {
  return new Promise((ok, ko) => {
    if (f.size > limiteMo * 1024 * 1024) { ok({ tropGrosPourStockage: true }); return; }
    const r = new FileReader();
    r.onload = () => {
      const contenu = typeof r.result === "string" ? r.result : undefined;
      ok({ contenu, tropGrosPourStockage: false });
    };
    r.onerror = () => ko(new Error("le fichier n'a pas pu être lu"));
    r.readAsDataURL(f);
  });
}

/* Vignette GARANTIE pour l'aperçu et l'historique, quelle que soit la taille
   de la photo d'origine : on redimensionne en JPEG compact. */
export function vignette(f: File, maxCote = 720, qualite = 0.72): Promise<string | undefined> {
  return new Promise((ok) => {
    const url = URL.createObjectURL(f);
    const img = new Image();
    const fin = (res?: string) => { URL.revokeObjectURL(url); ok(res); };
    img.onload = () => {
      try {
        const echelle = Math.min(1, maxCote / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.naturalWidth * echelle));
        c.height = Math.max(1, Math.round(img.naturalHeight * echelle));
        const ctx = c.getContext("2d");
        if (!ctx) return fin(undefined);
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, c.width, c.height);
        const encodage = c.toDataURL("image/jpeg", qualite);
        fin(encodage.length < LIMITE_STOCKAGE_KO * 1024 * 1.4 ? encodage : c.toDataURL("image/jpeg", 0.55));
      } catch {
        fin(undefined);
      }
    };
    img.onerror = () => fin(undefined);
    img.src = url;
  });
}

export function telecharge(url64: string, nom: string) {
  const a = document.createElement("a");
  a.href = url64;
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
