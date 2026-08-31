import { useEffect, useMemo, useRef, useState } from "react";
import { MATIERES, CLASSES, matiereById, classeLabel } from "../data";
import { useStock, sauve, charge } from "../lib";
import {
  CLES, CATALOGUE, BADGES, NIVEAUX,
  type ProfilParcours, type Activite, type EntreeHistorique, type Notif, type Reglages, type TypeActivite,
  pasDuJour, serieJours, minutesSemaine, cleSemaine, xpTotal, niveauPour, difficultes,
  defiHebdo, progressionDefi, evaluerBadges, genererNotifs, rapportParcours, dateJour,
} from "../parcours";
import { Icone, Badge } from "../components";

const OBJECTIFS = ["Réussir mon BEPC", "Réussir mon BAC", "Progresser en maths", "Progresser en français", "Être régulier toute l'année", "Préparer les compositions"];

const TYPE_META: Record<TypeActivite, { label: string; icone: string }> = {
  cours: { label: "Cours", icone: "livre" },
  capsule: { label: "Capsule", icone: "eclair" },
  exercice: { label: "Exercice", icone: "cible" },
  quiz: { label: "Quiz", icone: "etoile" },
};

const feter = () => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  import("canvas-confetti").then((c) => c.default({ particleCount: 110, spread: 75, origin: { y: 0.65 }, colors: ["#177a53", "#f07f00", "#f8f5ea", "#3dbb84", "#ffbe70"] })).catch(() => {});
};

export default function Parcours() {
  const [profil, setProfil] = useStock<ProfilParcours | null>(CLES.profil, null);
  if (!profil) return <Onboarding onFini={setProfil} />;
  return <TableauDeBord profil={profil} setProfil={setProfil} />;
}

/* ============================ ONBOARDING ============================ */

function Onboarding({ onFini }: { onFini: (p: ProfilParcours) => void }) {
  const [profilGlobal] = useStock<{ classeId: string | null }>("profil", { classeId: null });
  const [etape, setEtape] = useState(0);
  const [prenom, setPrenom] = useState("");
  const [classeId, setClasseId] = useState(profilGlobal.classeId ?? "3e");
  const [objectifs, setObjectifs] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [autoEval, setAutoEval] = useState<Record<string, 1 | 2 | 3>>({});

  const groupe = classeId.length > 2 ? "lycee" : "college";
  const matieresEvaluees = useMemo(() => {
    const base = [...favorites];
    for (const m of MATIERES.filter((x) => x.groupes.includes(groupe))) if (base.length >= 5) break; else if (!base.includes(m.id)) base.push(m.id);
    return base.slice(0, 6);
  }, [favorites, groupe]);

  const suivant = () => { if (etape < 3) setEtape(etape + 1); };
  const terminer = () => {
    const p: ProfilParcours = { prenom: prenom.trim() || "Champion·ne", classeId, objectifs, favorites, autoEval, creeLe: new Date().toISOString() };
    onFini(p);
    feter();
  };

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-8 sm:py-12">
      <div className="chalkboard rounded-3xl p-6 text-center sm:p-8">
        <p className="relative z-10 font-chalk text-2xl text-or-400">Bienvenue dans ton parcours 🌱</p>
        <h1 className="relative z-10 mt-1 font-display text-3xl font-extrabold text-craie">3 minutes pour un parcours <span className="text-or-400">sur mesure</span></h1>
        <div className="relative z-10 mx-auto mt-4 flex max-w-[220px] gap-1.5">
          {[0, 1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${i <= etape ? "bg-or-500" : "bg-craie/20"}`} />)}
        </div>
      </div>

      <div className="card popin -mt-4 rounded-3xl p-6 sm:p-8" key={etape}>
        {etape === 0 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-ink">D'abord, on fait connaissance</h2>
              <p className="mt-1 text-[13.5px] text-ink-2">Ton parcours sera calculé sur ton appareil, avec tes réponses — rien n'est inventé.</p>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-[12.5px] font-bold uppercase tracking-wide text-ink-2">Ton prénom</span>
              <input className="field text-[16px] font-bold" value={prenom} onChange={(e) => setPrenom(e.target.value)} placeholder="Ex. : Aya" />
            </label>
            <div>
              <span className="mb-1.5 block text-[12.5px] font-bold uppercase tracking-wide text-ink-2">Ta classe</span>
              <div className="flex flex-wrap gap-1.5">
                {CLASSES.map((c) => (
                  <button key={c.id} onClick={() => setClasseId(c.id)} className={`rounded-lg border-[1.5px] px-3 py-1.5 text-[13px] font-bold transition-all ${classeId === c.id ? "border-vert-800 bg-vert-800 text-craie shadow-md" : "border-ink/15 bg-white text-ink-2 hover:border-vert-600"}`}>{c.label}</button>
                ))}
              </div>
            </div>
          </div>
        )}

        {etape === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-ink">Ton objectif cette année ?</h2>
              <p className="mt-1 text-[13.5px] text-ink-2">Choisis-en 1 à 3 — ils pèsent dans tes recommandations.</p>
            </div>
            <div className="flex flex-col gap-2">
              {OBJECTIFS.map((o) => {
                const actif = objectifs.includes(o);
                return (
                  <button key={o} onClick={() => setObjectifs((p) => actif ? p.filter((x) => x !== o) : p.length < 3 ? [...p, o] : p)} className={`flex items-center gap-3 rounded-xl border-[1.5px] px-4 py-3 text-left text-[14px] font-bold transition-all ${actif ? "border-or-500 bg-or-100 text-or-800 shadow-sm" : "border-ink/12 bg-white text-ink-2 hover:border-or-400"}`}>
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-[1.5px] ${actif ? "border-or-600 bg-or-500 text-white" : "border-ink/25"}`}>{actif && <Icone nom="coche" taille={13} />}</span>
                    {o}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {etape === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-ink">Tes matières préférées</h2>
              <p className="mt-1 text-[13.5px] text-ink-2">Le plaisir fait la régularité — on en glissera dans ta semaine.</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {MATIERES.filter((m) => m.groupes.includes(groupe)).map((m) => {
                const actif = favorites.includes(m.id);
                return (
                  <button key={m.id} onClick={() => setFavorites((p) => actif ? p.filter((x) => x !== m.id) : p.length < 4 ? [...p, m.id] : p)} className={`flex items-center gap-2.5 rounded-xl border-[1.5px] px-3 py-2.5 text-left text-[13px] font-bold transition-all ${actif ? "border-transparent text-white shadow-md" : "border-ink/12 bg-white text-ink-2 hover:border-ink/30"}`} style={actif ? { background: m.teinte } : undefined}>
                    <Icone nom={m.icone} taille={17} /> {m.nom}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {etape === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-ink">Comment tu te sens ?</h2>
              <p className="mt-1 text-[13.5px] text-ink-2">Honnêtement — c'est ton point de départ, et tes vrais résultats ajusteront la suite.</p>
            </div>
            <div className="space-y-3">
              {matieresEvaluees.map((mid) => {
                const m = matiereById(mid);
                return (
                  <div key={mid} className="flex flex-wrap items-center gap-2 rounded-xl border border-ink/10 bg-white p-3">
                    <span className="flex items-center gap-2 text-[13.5px] font-bold text-ink"><span className="flex h-7 w-7 items-center justify-center rounded-lg text-white" style={{ background: m?.teinte }}><Icone nom={m?.icone ?? "livre"} taille={15} /></span>{m?.nom}</span>
                    <div className="ml-auto flex gap-1">
                      {([[1, "Je bloque"], [2, "Ça va"], [3, "À l'aise"]] as const).map(([v, lab]) => (
                        <button key={v} onClick={() => setAutoEval((p) => ({ ...p, [mid]: v }))} className={`rounded-lg px-2.5 py-1.5 text-[11.5px] font-bold transition-all ${autoEval[mid] === v ? (v === 1 ? "bg-or-500 text-white" : v === 2 ? "bg-vert-500 text-white" : "bg-vert-800 text-craie") : "bg-ink/5 text-ink-2 hover:bg-ink/10"}`}>{lab}</button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between">
          <button onClick={() => setEtape(Math.max(0, etape - 1))} className={`rounded-xl border-[1.5px] border-ink/15 px-4 py-2.5 text-[13.5px] font-bold text-ink-2 hover:border-ink/40 ${etape === 0 ? "invisible" : ""}`}>Retour</button>
          {etape < 3
            ? <button onClick={suivant} className="rounded-xl bg-vert-800 px-6 py-2.5 text-[14px] font-bold text-craie transition-all hover:-translate-y-0.5 hover:bg-vert-700">Continuer</button>
            : <button onClick={terminer} className="rounded-xl bg-or-500 px-6 py-2.5 text-[14px] font-bold text-[#2b1600] transition-all hover:-translate-y-0.5 hover:bg-or-400">C'est parti ! 🚀</button>}
        </div>
      </div>
    </div>
  );
}

/* ============================ TABLEAU DE BORD ============================ */

function TableauDeBord({ profil, setProfil }: { profil: ProfilParcours; setProfil: (p: ProfilParcours) => void }) {
  const [hist, setHist] = useStock<EntreeHistorique[]>(CLES.historique, []);
  const [badges, setBadges] = useStock<string[]>(CLES.badges, []);
  const [notifs, setNotifs] = useStock<Notif[]>(CLES.notifs, []);
  const [reglages, setReglages] = useStock<Reglages>(CLES.reglages, { actif: true, heure: "17:00", maxJour: 2 });
  const [defi, setDefi] = useState(() => defiHebdo(profil, hist));
  const [pas, setPas] = useState(() => pasDuJour(profil, hist));
  const [enCours, setEnCours] = useState<Activite | null>(null);
  const [panneauNotifs, setPanneauNotifs] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [flotXp, setFlotXp] = useState<{ montant: number; cle: number } | null>(null);
  const [filtreType, setFiltreType] = useState<"tous" | TypeActivite>("tous");
  const [filtreMatiere, setFiltreMatiere] = useState<string>("toutes");
  const [rapport, setRapport] = useState(false);
  const explorateurRef = useRef<HTMLDivElement>(null);

  /* Notifications du jour — plafonnées, jamais envahissantes */
  useEffect(() => {
    const ns = genererNotifs(profil, hist, reglages);
    if (ns.length) {
      setNotifs((prev) => [...ns.filter((n) => !prev.some((p) => p.id === n.id)), ...prev].slice(0, 30));
      setToast(ns[0].texte);
      const t = setTimeout(() => setToast(null), 6500);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const serie = serieJours(hist);
  const xp = xpTotal(hist);
  const niveau = niveauPour(xp);
  const semaine = cleSemaine();
  const minutes = minutesSemaine(hist, semaine);
  const OBJECTIF_MIN = 90;
  const diff = difficultes(profil, hist);
  const visibles = diff.filter((d) => hist.some((h) => h.matiereId === d.matiereId) || profil.autoEval[d.matiereId]).slice(0, 4);
  const progDefi = progressionDefi(defi, hist);
  const pasFaites = pas.filter((p) => p.fait).length;
  const nonLues = notifs.filter((n) => !n.lue).length;

  /* Jours de la semaine (points) */
  const joursSemaine = useMemo(() => {
    const jours: { label: string; actif: boolean; aujourdHui: boolean }[] = [];
    const d = new Date();
    const decalage = (d.getDay() + 6) % 7; // lundi = 0
    for (let i = 0; i < 7; i++) {
      const dd = new Date(d);
      dd.setDate(d.getDate() - decalage + i);
      const cle = dateJour(dd);
      jours.push({ label: "LMJVSDD"[i], actif: hist.some((h) => h.date.startsWith(cle)), aujourdHui: i === decalage });
    }
    return jours;
  }, [hist]);

  const terminer = (activite: Activite, score: number | null) => {
    let gain = activite.xp;
    if (score != null) gain = Math.round(activite.xp * (0.4 + 0.7 * score));
    if (score === 1) gain += 6;
    const entree: EntreeHistorique = { id: String(Date.now()), activiteId: activite.id, matiereId: activite.matiereId, type: activite.type, date: new Date().toISOString(), score, xp: gain };
    const nouvHist = [...hist, entree];
    setHist(nouvHist);
    setPas(pasDuJour(profil, nouvHist));

    /* Défi de la semaine */
    const prog = progressionDefi(defi, nouvHist);
    if (prog.termine && !defi.fait) {
      const d2 = { ...defi, fait: true };
      sauve(CLES.defi, d2);
      setDefi(d2);
    }

    /* Badges */
    const nouveaux = evaluerBadges(profil, nouvHist, badges, prog.termine);
    if (nouveaux.length) {
      const tous = [...badges, ...nouveaux];
      setBadges(tous);
      const noms = nouveaux.map((id) => BADGES.find((b) => b.id === id)?.nom).join(", ");
      setNotifs((prev) => [{ id: "badge-" + Date.now(), texte: `Badge débloqué : ${noms} 🎉`, icone: "medaille", date: new Date().toISOString(), lue: false }, ...prev].slice(0, 30));
      setToast(`🎉 Nouveau badge : ${noms}`);
      feter();
      setTimeout(() => setToast(null), 5000);
    }

    setFlotXp({ montant: gain, cle: Date.now() });
    setEnCours(null);
    if (pas.filter((p) => p.fait).length + 1 >= 3) feter();
  };

  const exporterPlan = () => {
    const lignes = [
      "EDUK'AFRIKA — Mon plan d'apprentissage",
      `Élève : ${profil.prenom} · ${classeLabel(profil.classeId)} · Semaine ${semaine}`,
      "",
      "Mes 3 pas du jour :",
      ...pas.map((p, i) => `  ${i + 1}. [${TYPE_META[p.activite.type].label} · ${p.activite.duree} min] ${p.activite.titre}${p.fait ? " ✓ fait" : ""}`),
      "",
      "Mon défi de la semaine :",
      ...progDefi.lignes.map((l) => `  • ${l.label} — ${l.fait}/${l.cible}`),
      "",
      "À renforcer en priorité : " + (visibles.filter((v) => v.statut === "a_renforcer").map((v) => matiereById(v.matiereId)?.nom).join(", ") || "aucune difficulté marquée"),
      "",
      "Fonctionne hors connexion — contenu vérifié du programme ivoirien.",
    ].join("\n");
    const blob = new Blob([lignes], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "plan-eduk-afrika.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const explorer = CATALOGUE
    .filter((a) => (filtreType === "tous" || a.type === filtreType) && (filtreMatiere === "toutes" || a.matiereId === filtreMatiere))
    .filter((a) => matiereById(a.matiereId)?.groupes.includes(profil.classeId && profil.classeId.length > 2 ? "lycee" : "college"))
    .slice(0, 18);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 sm:px-6">
      {/* ---------- En-tête vivant ---------- */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-chalk text-2xl leading-none text-or-600">Akwaaba 👋</p>
          <h1 className="truncate font-display text-[32px] font-extrabold leading-tight text-ink sm:text-4xl">Bonjour {profil.prenom} !</h1>
          <p className="text-[13px] font-bold text-ink-2">{classeLabel(profil.classeId)} · objectif {minutes}/{OBJECTIF_MIN} min cette semaine</p>
        </div>
        <button onClick={() => setPanneauNotifs(true)} className="relative flex h-12 w-12 items-center justify-center rounded-2xl border-[1.5px] border-ink/15 bg-white text-ink transition-all hover:-translate-y-0.5 hover:border-or-500" aria-label="Notifications">
          <Icone nom="cloche" taille={21} />
          {nonLues > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-or-500 px-1 text-[10.5px] font-extrabold text-white">{nonLues}</span>}
        </button>
        <div className={`flex items-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-[15px] font-extrabold text-white shadow-md ${serie > 0 ? "bg-or-500" : "bg-ink/20 text-ink-2"}`}>
          <span className={serie > 0 ? "flamme-vive" : ""}><Icone nom="flamme" taille={19} /></span> {serie} j
        </div>
      </div>

      {/* ---------- Niveau & XP ---------- */}
      <div className="card relative mt-5 overflow-hidden rounded-3xl p-5">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-vert-800 text-or-400"><Icone nom={niveau.actuel.icone} taille={27} /></span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <p className="font-display text-lg font-extrabold text-ink">{niveau.actuel.nom}</p>
              <p className="text-[12px] font-bold text-ink-2">niveau {niveau.idx + 1}/{NIVEAUX.length}</p>
              {flotXp && <span key={flotXp.cle} className="xp-float font-display text-[15px] font-extrabold text-or-600">+{flotXp.montant} XP</span>}
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-ink/8">
              <div className="h-full rounded-full bg-gradient-to-r from-vert-600 to-vert-400 transition-all duration-700" style={{ width: `${Math.max(4, niveau.progression * 100)}%` }} />
            </div>
            <p className="mt-1.5 text-[11.5px] font-bold text-ink-2">{xp} XP {niveau.prochain ? `· encore ${niveau.prochain.seuil - xp} XP pour « ${niveau.prochain.nom} »` : "· niveau maximal atteint !"}</p>
          </div>
          <div className="text-right">
            <p className="font-display text-3xl font-extrabold leading-none text-vert-700">{hist.length}</p>
            <p className="text-[10.5px] font-extrabold uppercase tracking-wide text-ink-2">activités</p>
          </div>
        </div>
      </div>

      {/* ---------- Mes 3 pas du jour ---------- */}
      <div className="mt-8 flex items-end justify-between">
        <div>
          <p className="font-chalk text-xl leading-none text-or-600">aujourd'hui</p>
          <h2 className="font-display text-2xl font-extrabold text-ink">Tes 3 pas du jour</h2>
        </div>
        <span className={`rounded-full px-3 py-1 text-[12px] font-extrabold ${pasFaites === 3 ? "bg-vert-100 text-vert-800" : "bg-ink/6 text-ink-2"}`}>{pasFaites}/3 terminés</span>
      </div>
      <div className="mt-4 space-y-3">
        {pas.map(({ activite, fait }, i) => {
          const m = matiereById(activite.matiereId);
          return (
            <div key={activite.id} className={`popin flex items-center gap-3 rounded-2xl border-[1.5px] p-4 transition-all duration-300 ${fait ? "border-vert-200 bg-vert-50" : "card border-transparent"}`} style={{ animationDelay: `${i * 90}ms` }}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: m?.teinte }}><Icone nom={TYPE_META[activite.type].icone} taille={21} /></span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-ink-2">
                  <span style={{ color: m?.teinte }}>{m?.nom}</span> · {TYPE_META[activite.type].label} · {activite.duree} min · +{activite.xp} XP
                </p>
                <p className={`truncate text-[15px] font-extrabold ${fait ? "text-ink-2 line-through" : "text-ink"}`}>{activite.titre}</p>
              </div>
              {fait ? (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-vert-700 text-craie"><Icone nom="coche" taille={18} /></span>
              ) : (
                <button onClick={() => setEnCours(activite)} className="shrink-0 rounded-xl bg-ink px-4 py-2.5 text-[13px] font-extrabold text-craie transition-all hover:-translate-y-0.5 hover:bg-vert-800">Go !</button>
              )}
            </div>
          );
        })}
        {pasFaites === 3 && (
          <div className="popin chalkboard rounded-2xl p-4 text-center">
            <p className="relative z-10 font-display text-lg font-extrabold text-or-400">Journée complète 🎉 Reviens demain pour garder ta série !</p>
          </div>
        )}
      </div>

      {/* ---------- Semaine : anneau + points ---------- */}
      <div className="mt-8 grid gap-4 sm:grid-cols-[auto_1fr]">
        <div className="card flex items-center justify-center rounded-3xl p-5">
          <Anneau minutes={minutes} objectif={OBJECTIF_MIN} />
        </div>
        <div className="card rounded-3xl p-5">
          <p className="font-display text-[15px] font-extrabold text-ink">Ta semaine {semaine}</p>
          <div className="mt-3 flex items-center justify-between gap-1.5">
            {joursSemaine.map((j, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                <span className={`flex h-9 w-9 items-center justify-center rounded-full text-[11.5px] font-extrabold transition-all ${j.actif ? "bg-vert-700 text-craie shadow" : j.aujourdHui ? "border-2 border-dashed border-or-500 text-or-600" : "bg-ink/6 text-ink-2"}`}>{j.label}</span>
                {j.aujourdHui && <span className="h-1 w-1 rounded-full bg-or-500" />}
              </div>
            ))}
          </div>
          <p className="mt-3 text-[12.5px] leading-relaxed text-ink-2">Petites sessions régulières &gt; grosses soirées de panique. <strong className="text-ink">{minutes} min</strong> accumulées cette semaine — {minutes >= OBJECTIF_MIN ? "objectif atteint, bravo ! 🏆" : `encore ${OBJECTIF_MIN - minutes} min pour l'objectif`}</p>
        </div>
      </div>

      {/* ---------- Ce qui coince ---------- */}
      <div className="mt-8">
        <p className="font-chalk text-xl leading-none text-or-600">honnêtement</p>
        <h2 className="font-display text-2xl font-extrabold text-ink">Ce qui coince, ce qui brille</h2>
        <p className="mt-1 text-[13px] text-ink-2">Calculé sur tes quiz, exercices et ton auto-évaluation — tes recommandations en tiennent déjà compte.</p>
        <div className="card mt-4 space-y-3.5 rounded-3xl p-5">
          {(visibles.length ? visibles : diff.slice(0, 4)).map((d) => {
            const m = matiereById(d.matiereId);
            return (
              <div key={d.matiereId} className="flex items-center gap-3">
                <span className="w-32 shrink-0 truncate text-[13px] font-extrabold text-ink">{m?.nom}</span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-ink/8">
                  <div className="bargrow h-full rounded-full" style={{ width: `${Math.round(d.taux * 100)}%`, background: d.statut === "a_renforcer" ? "#f07f00" : d.statut === "point_fort" ? "#177a53" : "#7ed4a9" }} />
                </div>
                <span className={`w-20 shrink-0 rounded-full px-2 py-0.5 text-center text-[10.5px] font-extrabold ${d.statut === "a_renforcer" ? "bg-or-100 text-or-800" : d.statut === "point_fort" ? "bg-vert-100 text-vert-800" : "bg-ink/6 text-ink-2"}`}>
                  {d.statut === "a_renforcer" ? "À renforcer" : d.statut === "point_fort" ? "Point fort" : `${Math.round(d.taux * 100)} %`}
                </span>
                <button onClick={() => { setFiltreMatiere(d.matiereId); setFiltreType("tous"); explorateurRef.current?.scrollIntoView({ behavior: "smooth" }); }} className="shrink-0 text-[12px] font-extrabold text-vert-700 underline decoration-dotted underline-offset-2 hover:text-or-600">S'entraîner</button>
              </div>
            );
          })}
        </div>
      </div>

      {/* ---------- Défi de la semaine (ticket) ---------- */}
      <div className="mt-8">
        <p className="font-chalk text-xl leading-none text-or-600">cette semaine</p>
        <h2 className="font-display text-2xl font-extrabold text-ink">Ton défi 🏆</h2>
        <div className="ticket card mt-4 rounded-2xl bg-vert-950 p-5 text-craie">
          <div className="relative z-10 flex flex-wrap items-center gap-4">
            <span className={`flex h-14 w-14 items-center justify-center rounded-2xl ${progDefi.termine ? "bg-or-500 text-[#2b1600]" : "bg-craie/10 text-or-400"}`}><Icone nom="trophee" taille={28} /></span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg font-extrabold">{progDefi.termine ? "Défi réussi — champion·ne !" : `Défi ${semaine}`}</p>
              <ul className="mt-2 space-y-1.5">
                {progDefi.lignes.map((l, i) => (
                  <li key={i} className="flex items-center gap-2 text-[13px] font-bold text-craie/85">
                    <span className={`flex h-5 w-5 items-center justify-center rounded-md border-[1.5px] ${l.fait >= l.cible ? "border-or-400 bg-or-500 text-[#2b1600]" : "border-craie/40"}`}>{l.fait >= l.cible && <Icone nom="coche" taille={11} />}</span>
                    <span className={l.fait >= l.cible ? "line-through opacity-60" : ""}>{l.label}</span>
                    <span className="ml-auto font-display text-or-400">{l.fait}/{l.cible}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="text-center">
              <p className="font-display text-4xl font-extrabold text-or-400">{Math.round((progDefi.total / progDefi.cible) * 100)}<span className="text-xl">%</span></p>
              <p className="text-[10.5px] font-extrabold uppercase tracking-wide text-craie/60">accompli</p>
            </div>
          </div>
        </div>
      </div>

      {/* ---------- Badges ---------- */}
      <div className="mt-8">
        <p className="font-chalk text-xl leading-none text-or-600">ta collection</p>
        <h2 className="font-display text-2xl font-extrabold text-ink">Badges & récompenses</h2>
        <div className="nicescroll -mx-4 mt-4 flex gap-3 overflow-x-auto px-4 pb-2">
          {BADGES.map((b) => {
            const obtenu = badges.includes(b.id);
            return (
              <div key={b.id} className={`sticker relative w-[124px] shrink-0 rounded-2xl border-[1.5px] p-3.5 text-center transition-transform ${obtenu ? "rotate-[-1.5deg] border-transparent text-white shadow-lg" : "border-dashed border-ink/25 bg-white/70 opacity-70"}`} style={obtenu ? { background: b.teinte } : undefined} title={b.description}>
                <span className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full ${obtenu ? "bg-white/20 text-white" : "bg-ink/5 text-ink-2"}`}><Icone nom={obtenu ? b.icone : "cadenas"} taille={21} /></span>
                <p className={`mt-2 text-[12px] font-extrabold leading-tight ${obtenu ? "text-white" : "text-ink-2"}`}>{b.nom}</p>
                <p className={`mt-0.5 text-[9.5px] font-bold leading-snug ${obtenu ? "text-white/75" : "text-ink-2/70"}`}>{b.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* ---------- Explorateur de ressources ---------- */}
      <div ref={explorateurRef} className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-chalk text-xl leading-none text-or-600">à ton rythme</p>
            <h2 className="font-display text-2xl font-extrabold text-ink">Explorer les ressources</h2>
          </div>
          <Badge ton="vert"><Icone nom="nuage" taille={12} /> 100 % hors ligne</Badge>
        </div>
        <div className="nicescroll mt-4 flex gap-1.5 overflow-x-auto pb-1">
          {([["tous", "Tout"], ["cours", "Cours"], ["capsule", "Capsules"], ["exercice", "Exercices"], ["quiz", "Quiz"]] as const).map(([v, lab]) => (
            <button key={v} onClick={() => setFiltreType(v)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-extrabold transition-all ${filtreType === v ? "bg-ink text-craie shadow" : "bg-ink/6 text-ink-2 hover:bg-ink/12"}`}>{lab}</button>
          ))}
          <span className="mx-1 self-center text-ink/20">·</span>
          <button onClick={() => setFiltreMatiere("toutes")} className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-extrabold transition-all ${filtreMatiere === "toutes" ? "bg-vert-800 text-craie shadow" : "bg-ink/6 text-ink-2 hover:bg-ink/12"}`}>Toutes matières</button>
          {MATIERES.filter((m) => m.groupes.includes(profil.classeId && profil.classeId.length > 2 ? "lycee" : "college")).map((m) => (
            <button key={m.id} onClick={() => setFiltreMatiere(m.id)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-extrabold transition-all ${filtreMatiere === m.id ? "text-white shadow" : "bg-ink/6 text-ink-2 hover:bg-ink/12"}`} style={filtreMatiere === m.id ? { background: m.teinte } : undefined}>{m.nom}</button>
          ))}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {explorer.map((a) => {
            const m = matiereById(a.matiereId);
            const deja = hist.some((h) => h.activiteId === a.id);
            return (
              <button key={a.id} onClick={() => setEnCours(a)} className="card card-tab group flex items-center gap-3 rounded-2xl p-4 text-left" style={{ "--tab": m?.teinte } as React.CSSProperties}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: m?.teinte }}><Icone nom={TYPE_META[a.type].icone} taille={19} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-extrabold text-ink group-hover:text-vert-800">{a.titre}</span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[11px] font-bold text-ink-2">{m?.nom} · {a.duree} min · +{a.xp} XP {deja && <span className="text-vert-700">✓ déjà fait</span>}</span>
                </span>
                <Icone nom="fleche" taille={17} className="shrink-0 text-ink/30 transition-all group-hover:translate-x-1 group-hover:text-or-600" />
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={exporterPlan} className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-ink/15 bg-white px-4 py-2.5 text-[13px] font-extrabold text-ink-2 transition-colors hover:border-vert-700 hover:text-vert-800"><Icone nom="telecharger" taille={16} /> Télécharger mon plan (hors ligne)</button>
          <button onClick={() => setRapport(true)} className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-ink/15 bg-white px-4 py-2.5 text-[13px] font-extrabold text-ink-2 transition-colors hover:border-or-500 hover:text-or-700"><Icone nom="famille" taille={16} /> Rapport parents / enseignants</button>
        </div>
      </div>

      {/* ---------- Pied de page du parcours ---------- */}
      <p className="mt-8 flex items-start gap-2 rounded-2xl border border-vert-200 bg-vert-50 p-4 text-[12px] leading-relaxed text-vert-800">
        <Icone nom="bouclier" taille={15} className="mt-0.5 shrink-0" />
        Ton parcours vit sur ton appareil : recommandations, historique et badges fonctionnent sans connexion. Tout est calculé à partir de TES résultats — jamais de statistique inventée. <button onClick={() => { if (window.confirm("Réinitialiser tout le parcours ? (historique, badges, profil)")) { [CLES.profil, CLES.historique, CLES.badges, CLES.notifs, CLES.defi].forEach((c) => localStorage.removeItem("eduk." + c)); window.location.hash = "#/parcours"; window.location.reload(); } }} className="font-extrabold underline decoration-dotted">Réinitialiser</button>
      </p>

      {/* ---------- Surcouches ---------- */}
      {enCours && <Runner activite={enCours} onFermer={() => setEnCours(null)} onTerminer={terminer} />}
      {panneauNotifs && <PanneauNotifs notifs={notifs} setNotifs={setNotifs} reglages={reglages} setReglages={setReglages} onFermer={() => setPanneauNotifs(false)} />}
      {rapport && <ModaleRapport profil={profil} hist={hist} onFermer={() => setRapport(false)} />}
      {toast && (
        <div className="popin fixed bottom-5 left-1/2 z-50 w-[92%] max-w-md -translate-x-1/2">
          <p className="flex items-center gap-2.5 rounded-2xl bg-ink px-4 py-3 text-[13.5px] font-bold text-craie shadow-2xl"><Icone nom="cloche" taille={17} className="shrink-0 text-or-400" /> {toast}</p>
        </div>
      )}
    </div>
  );
}

/* ============================ ANNEAU ============================ */

function Anneau({ minutes, objectif }: { minutes: number; objectif: number }) {
  const r = 52, c = 2 * Math.PI * r;
  const pct = Math.min(1, minutes / objectif);
  return (
    <div className="relative">
      <svg width="132" height="132" viewBox="0 0 132 132">
        <circle cx="66" cy="66" r={r} fill="none" stroke="rgba(14,33,26,.1)" strokeWidth="12" />
        <circle cx="66" cy="66" r={r} fill="none" stroke="#177a53" strokeWidth="12" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform="rotate(-90 66 66)" style={{ transition: "stroke-dashoffset 1s cubic-bezier(.2,.7,.2,1)" }} />
        {pct >= 1 && <circle cx="66" cy="66" r={r} fill="none" stroke="#f07f00" strokeWidth="3" strokeDasharray="4 8" transform="rotate(-90 66 66)" />}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="font-display text-[30px] font-extrabold leading-none text-ink">{minutes}<span className="text-[15px] text-ink-2">/{objectif}</span></p>
        <p className="text-[10.5px] font-extrabold uppercase tracking-wide text-ink-2">minutes</p>
      </div>
    </div>
  );
}

/* ============================ RUNNER D'ACTIVITÉ ============================ */

function Runner({ activite, onFermer, onTerminer }: { activite: Activite; onFermer: () => void; onTerminer: (a: Activite, score: number | null) => void }) {
  const m = matiereById(activite.matiereId);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 backdrop-blur-[2px] sm:items-center sm:p-4" onClick={onFermer}>
      <div className="popin flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-paper shadow-2xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-5 py-4 text-craie" style={{ background: m?.teinte }}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20"><Icone nom={TYPE_META[activite.type].icone} taille={18} /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-extrabold uppercase tracking-wide text-white/80">{m?.nom} · {TYPE_META[activite.type].label} · {activite.duree} min</p>
            <p className="truncate font-display text-[15px] font-extrabold">{activite.titre}</p>
          </div>
          <button onClick={onFermer} className="rounded-lg bg-white/15 p-2 hover:bg-white/25" aria-label="Fermer"><Icone nom="croix" taille={16} /></button>
        </div>
        <div className="nicescroll flex-1 overflow-y-auto">
          {activite.type === "cours" && <ContenuCours activite={activite} onTerminer={onTerminer} />}
          {activite.type === "capsule" && <Capsule activite={activite} onTerminer={onTerminer} />}
          {(activite.type === "exercice" || activite.type === "quiz") && <Quiz activite={activite} onTerminer={onTerminer} />}
        </div>
      </div>
    </div>
  );
}

function ContenuCours({ activite, onTerminer }: { activite: Activite; onTerminer: (a: Activite, s: number | null) => void }) {
  return (
    <div className="p-5 sm:p-6">
      <p className="font-chalk text-xl text-or-600">lis tranquillement, 6 minutes</p>
      <h3 className="mt-1 font-display text-xl font-extrabold text-ink">{activite.titre}</h3>
      <ul className="mt-4 space-y-2.5">
        {(activite.ecrans ?? []).map((l, i) => (
          <li key={i} className="rounded-xl border border-ink/8 bg-white p-3.5 text-[13.5px] leading-relaxed text-ink">{l}</li>
        ))}
      </ul>
      <button onClick={() => onTerminer(activite, null)} className="mt-5 w-full rounded-xl bg-vert-800 py-3.5 font-display text-[15px] font-extrabold text-craie transition-all hover:-translate-y-0.5 hover:bg-vert-700">J'ai compris ✓ (+{activite.xp} XP)</button>
    </div>
  );
}

function Capsule({ activite, onTerminer }: { activite: Activite; onTerminer: (a: Activite, s: number | null) => void }) {
  const ecrans = activite.ecrans ?? [];
  const [idx, setIdx] = useState(0);
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dernier = idx >= ecrans.length - 1;

  useEffect(() => {
    if (reduit || dernier) return;
    const t = setInterval(() => setIdx((i) => Math.min(i + 1, ecrans.length - 1)), 4500);
    return () => clearInterval(t);
  }, [reduit, dernier, ecrans.length]);

  return (
    <div className="p-5 sm:p-6">
      <div className="mb-4 flex gap-1.5">
        {ecrans.map((_, i) => (
          <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10">
            <span className={`block h-full rounded-full bg-or-500 ${i < idx ? "w-full" : i === idx && !reduit ? "w-full" : "w-0"}`} style={i === idx && !reduit ? { transition: "width 4.5s linear" } : undefined} />
          </span>
        ))}
      </div>
      <div key={idx} className="popin chalkboard min-h-[190px] rounded-2xl p-6">
        <p className="relative z-10 whitespace-pre-line font-display text-[17px] font-extrabold leading-relaxed text-craie">{ecrans[idx]}</p>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <button onClick={() => setIdx(Math.max(0, idx - 1))} disabled={idx === 0} className="rounded-xl border-[1.5px] border-ink/15 px-4 py-2.5 text-[13px] font-extrabold text-ink-2 hover:border-ink/40 disabled:opacity-40">← Préc.</button>
        <span className="text-[11.5px] font-bold text-ink-2">{idx + 1}/{ecrans.length} · {reduit ? "avance à ton rythme" : "défilement auto"}</span>
        {dernier
          ? <button onClick={() => onTerminer(activite, null)} className="rounded-xl bg-or-500 px-4 py-2.5 text-[13px] font-extrabold text-[#2b1600] transition-all hover:-translate-y-0.5 hover:bg-or-400">Terminer ✓ +{activite.xp} XP</button>
          : <button onClick={() => setIdx(idx + 1)} className="rounded-xl bg-vert-800 px-4 py-2.5 text-[13px] font-extrabold text-craie transition-all hover:-translate-y-0.5 hover:bg-vert-700">Suivant →</button>}
      </div>
    </div>
  );
}

function Quiz({ activite, onTerminer }: { activite: Activite; onTerminer: (a: Activite, s: number | null) => void }) {
  const questions = activite.questions ?? [];
  const [qIdx, setQIdx] = useState(0);
  const [choix, setChoix] = useState<number | null>(null);
  const [bonnes, setBonnes] = useState(0);
  const q = questions[qIdx];
  const repondu = choix != null;

  const repondre = (i: number) => {
    if (repondu) return;
    setChoix(i);
    if (i === q.bonne) setBonnes((b) => b + 1);
  };
  const suivant = () => {
    if (qIdx < questions.length - 1) { setQIdx(qIdx + 1); setChoix(null); }
    else onTerminer(activite, (bonnes + 0) / questions.length);
  };

  return (
    <div className="p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-ink/6 px-3 py-1 text-[11.5px] font-extrabold text-ink-2">Question {qIdx + 1}/{questions.length}</span>
        <span className="font-display text-[13px] font-extrabold text-vert-700">{bonnes} bonne{bonnes > 1 ? "s" : ""} réponse{bonnes > 1 ? "s" : ""}</span>
      </div>
      <h3 className="mt-4 font-display text-lg font-extrabold leading-snug text-ink">{q.q}</h3>
      <div className="mt-4 space-y-2">
        {q.opts.map((o, i) => {
          let cls = "border-ink/12 bg-white text-ink hover:border-vert-600";
          if (repondu) {
            if (i === q.bonne) cls = "border-vert-700 bg-vert-100 text-vert-800";
            else if (i === choix) cls = "border-red-300 bg-red-50 text-red-800";
            else cls = "border-ink/8 bg-white text-ink-2 opacity-60";
          }
          return (
            <button key={i} onClick={() => repondre(i)} disabled={repondu} className={`flex w-full items-center gap-3 rounded-xl border-[1.5px] px-4 py-3 text-left text-[14px] font-bold transition-all ${cls}`}>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-[1.5px] border-current text-[11px]">{repondu && i === q.bonne ? <Icone nom="coche" taille={13} /> : repondu && i === choix ? <Icone nom="croix" taille={12} /> : String.fromCharCode(65 + i)}</span>
              {o}
            </button>
          );
        })}
      </div>
      {repondu && (
        <div className={`popin mt-4 rounded-xl p-3.5 text-[13px] font-bold leading-relaxed ${choix === q.bonne ? "bg-vert-100 text-vert-800" : "bg-or-100 text-or-800"}`}>
          {choix === q.bonne ? "✓ Exact ! " : "✗ Pas tout à fait. "}{q.pourquoi}
        </div>
      )}
      {repondu && (
        <button onClick={suivant} className="mt-4 w-full rounded-xl bg-vert-800 py-3 text-[14px] font-extrabold text-craie transition-all hover:-translate-y-0.5 hover:bg-vert-700">
          {qIdx < questions.length - 1 ? "Question suivante →" : "Voir mon score ✓"}
        </button>
      )}
    </div>
  );
}

/* ============================ PANNEAU NOTIFICATIONS ============================ */

function PanneauNotifs({ notifs, setNotifs, reglages, setReglages, onFermer }: {
  notifs: Notif[]; setNotifs: (f: (p: Notif[]) => Notif[]) => void; reglages: Reglages; setReglages: (r: Reglages) => void; onFermer: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-[2px]" onClick={onFermer}>
      <div className="popin absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto nicescroll rounded-t-3xl bg-paper p-5 shadow-2xl sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[380px] sm:rounded-none" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-extrabold text-ink">Notifications</h3>
          <div className="flex gap-2">
            <button onClick={() => setNotifs((p) => p.map((n) => ({ ...n, lue: true })))} className="rounded-lg border border-ink/15 px-3 py-1.5 text-[12px] font-bold text-ink-2 hover:border-vert-700 hover:text-vert-800">Tout marquer lu</button>
            <button onClick={onFermer} className="rounded-lg border border-ink/15 p-1.5 text-ink-2" aria-label="Fermer"><Icone nom="croix" taille={16} /></button>
          </div>
        </div>
        <p className="mt-1 text-[12px] text-ink-2">Utiles, jamais envahissantes : {reglages.maxJour} max par jour.</p>
        <div className="mt-4 space-y-2.5">
          {notifs.length === 0 && <p className="rounded-xl border border-dashed border-ink/20 p-6 text-center text-[13px] text-ink-2">Rien pour l'instant — on ne te dérange que quand ça compte.</p>}
          {notifs.map((n) => (
            <div key={n.id} className={`flex items-start gap-3 rounded-xl border p-3.5 ${n.lue ? "border-ink/8 bg-white/60" : "border-or-200 bg-or-50"}`}>
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${n.lue ? "bg-ink/5 text-ink-2" : "bg-or-500 text-white"}`}><Icone nom={n.icone} taille={16} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold leading-snug text-ink">{n.texte}</p>
                <p className="mt-0.5 text-[10.5px] font-bold text-ink-2">{new Date(n.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })} · {new Date(n.date).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-5 rounded-2xl border border-ink/10 bg-white p-4">
          <p className="font-display text-[14px] font-extrabold text-ink">Rappels intelligents</p>
          <label className="mt-3 flex items-center justify-between gap-3">
            <span className="text-[13px] font-bold text-ink-2">Activer les rappels</span>
            <button onClick={() => setReglages({ ...reglages, actif: !reglages.actif })} className={`relative h-7 w-12 rounded-full transition-colors ${reglages.actif ? "bg-vert-700" : "bg-ink/15"}`} aria-label="Activer les rappels">
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${reglages.actif ? "left-6" : "left-1"}`} />
            </button>
          </label>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-[11px] font-extrabold uppercase tracking-wide text-ink-2">Heure du rappel</span>
              <input type="time" value={reglages.heure} onChange={(e) => setReglages({ ...reglages, heure: e.target.value })} className="field py-2 text-[13px] font-bold" />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-extrabold uppercase tracking-wide text-ink-2">Max / jour</span>
              <select value={reglages.maxJour} onChange={(e) => setReglages({ ...reglages, maxJour: Number(e.target.value) })} className="field py-2 text-[13px] font-bold">
                <option value={1}>1 notification</option><option value={2}>2 notifications</option><option value={3}>3 notifications</option>
              </select>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
function onFerme(fn: () => void) { return fn; }

/* ============================ RAPPORT (PARENTS / ENSEIGNANTS) ============================ */

export function ModaleRapport({ profil, hist, onFermer }: { profil: ProfilParcours; hist: EntreeHistorique[]; onFermer: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-[2px]" onClick={onFermer}>
      <div className="popin max-h-[88vh] w-full max-w-xl overflow-y-auto nicescroll rounded-3xl bg-paper p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-extrabold text-ink">Rapport de progression</h3>
          <button onClick={onFermer} className="rounded-lg border border-ink/15 p-2 text-ink-2" aria-label="Fermer"><Icone nom="croix" taille={16} /></button>
        </div>
        <RapportParcours />
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-vert-800 px-4 py-2.5 text-[13px] font-extrabold text-craie transition-all hover:-translate-y-0.5 hover:bg-vert-700"><Icone nom="doc" taille={15} /> Imprimer / PDF</button>
          <p className="flex items-center text-[11.5px] font-bold text-ink-2">Aussi visible (lecture seule) dans l'Espace Parents.</p>
        </div>
      </div>
    </div>
  );
}

/** Bloc de rapport — réutilisé dans l'Espace Parents (lecture seule). */
export function RapportParcours() {
  const profil = charge<ProfilParcours | null>(CLES.profil, null);
  const hist = charge<EntreeHistorique[]>(CLES.historique, []);
  if (!profil) {
    return <p className="mt-4 rounded-xl border border-dashed border-ink/20 p-6 text-center text-[13.5px] text-ink-2">Le parcours personnalisé n'est pas encore configuré sur cet appareil. L'élève doit d'abord répondre aux 4 petites questions d'accueil (section Parcours).</p>;
  }
  const r = rapportParcours(profil, hist);
  return (
    <div className="rapport-print mt-4 rounded-2xl border border-ink/10 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/10 pb-3">
        <div>
          <p className="font-display text-lg font-extrabold text-ink">{r.prenom} · {r.classe}</p>
          <p className="text-[11.5px] font-bold text-ink-2">EDUK'AFRIKA — Parcours personnalisé · {new Date().toLocaleDateString("fr-FR")}</p>
        </div>
        <Badge ton="vert"><Icone nom="bouclier" taille={12} /> Lecture seule — données réelles de l'élève</Badge>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { k: "Série en cours", v: `${r.serieJours} j`, ic: "flamme" },
          { k: "Minutes / semaine", v: `${r.minutes}/${r.objectifSemaine}`, ic: "horloge" },
          { k: "XP cumulés", v: String(r.xp), ic: "eclair" },
          { k: "Niveau", v: r.niveau, ic: "chemin" },
        ].map((s) => (
          <div key={s.k} className="rounded-xl bg-vert-50 p-3 text-center">
            <span className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-vert-800 text-or-400"><Icone nom={s.ic} taille={16} /></span>
            <p className="mt-1.5 font-display text-lg font-extrabold leading-none text-ink">{s.v}</p>
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-ink-2">{s.k}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[12px] font-extrabold uppercase tracking-wide text-ink-2">Résultats par matière</p>
      <div className="mt-2 space-y-2">
        {r.parMatiere.map((d) => (
          <div key={d.nom} className="flex items-center gap-3">
            <span className="w-28 shrink-0 truncate text-[12.5px] font-extrabold text-ink">{d.nom}</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-ink/8"><div className="h-full rounded-full" style={{ width: `${Math.round(d.taux * 100)}%`, background: d.teinte }} /></div>
            <span className="w-24 shrink-0 text-right text-[11px] font-bold text-ink-2">{d.statut === "a_renforcer" ? "à renforcer" : d.statut === "point_fort" ? "point fort" : "en progrès"} · {Math.round(d.taux * 100)} %</span>
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-[12px] font-extrabold uppercase tracking-wide text-ink-2">Badges ({r.badges.length}/{BADGES.length})</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {r.badges.length === 0 && <span className="text-[12px] text-ink-2">Aucun pour l'instant.</span>}
            {r.badges.map((id) => { const b = BADGES.find((x) => x.id === id); return b ? <span key={id} className="rounded-full px-2.5 py-1 text-[11px] font-extrabold text-white" style={{ background: b.teinte }}>{b.nom}</span> : null; })}
          </div>
        </div>
        <div>
          <p className="text-[12px] font-extrabold uppercase tracking-wide text-ink-2">Dernières activités</p>
          <ul className="mt-2 space-y-1">
            {r.recentes.length === 0 && <li className="text-[12px] text-ink-2">Aucune activité enregistrée.</li>}
            {r.recentes.map((a, i) => (
              <li key={i} className="flex items-center gap-2 text-[12px] text-ink"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-vert-600" /><span className="truncate">{a.titre}</span><span className="ml-auto shrink-0 text-ink-2">{a.date}{a.score != null ? ` · ${Math.round(a.score * 100)} %` : ""}</span></li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-4 border-t border-ink/10 pt-3 text-[10.5px] leading-relaxed text-ink-2">Ces chiffres proviennent uniquement des activités réellement faites par l'élève sur son appareil (quiz, exercices, cours, capsules). Aucune estimation, aucune statistique inventée. L'élève et l'école gardent la maîtrise de ces données.</p>
    </div>
  );
}
