import { useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import {
  MATIERES, matiereById, CLASSES, classeLabel,
  ELEVES_SEED, STATUTS, NOTES_SEED, TYPES_EVALUATION, moyennePonderee,
  CRENEAUX_SEED, JOURS, genererICS, lienGoogleCalendar, telechargerTexte,
  type Eleve, type StatutEleve, type Note, type Creneau,
} from "../data";
import { useStock } from "../lib";
import { Section, TitreSection, Badge, Icone, Reveal } from "../components";

const ONGLETS = [
  { id: "tableau", label: "Tableau de bord", ic: "cible" },
  { id: "eleves", label: "Gestion des élèves", ic: "eleve" },
  { id: "notes", label: "Saisie des notes", ic: "livre" },
  { id: "planning", label: "Cours & calendrier", ic: "calendrier" },
] as const;

const noteCouleur = (m: number | null) => (m === null ? "#6b7280" : m >= 12 ? "#177a53" : m >= 10 ? "#f07f00" : "#dc2626");

export default function Enseignant() {
  const [onglet, setOnglet] = useState<string>("tableau");
  const [eleves, setEleves] = useStock<Eleve[]>("enseign.eleves", ELEVES_SEED);
  const [notes, setNotes] = useStock<Note[]>("enseign.notes", NOTES_SEED);
  const [creneaux] = useStock<Creneau[]>("enseign.creneaux", CRENEAUX_SEED);

  return (
    <Section>
      <TitreSection
        surtitre="Console pédagogique — données de démonstration"
        titre={<>Espace <span className="text-vert-700">Enseignant</span></>}
        texte="Suivi des performances en un coup d'œil, gestion des inscriptions, saisie des notes avec moyennes pondérées automatiques, et export de vos créneaux vers Google Calendar ou Calendly."
      />

      <div className="nicescroll mb-8 flex gap-1.5 overflow-x-auto rounded-xl bg-ink/5 p-1">
        {ONGLETS.map((o) => (
          <button key={o.id} onClick={() => setOnglet(o.id)} className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 text-[13.5px] font-bold transition-colors ${onglet === o.id ? "bg-vert-800 text-craie" : "text-ink-2 hover:text-ink"}`}>
            <Icone nom={o.ic} taille={16} /> {o.label}
          </button>
        ))}
      </div>

      <div className="popin" key={onglet}>
        {onglet === "tableau" && <Tableau eleves={eleves} notes={notes} />}
        {onglet === "eleves" && <GestionEleves eleves={eleves} setEleves={setEleves} />}
        {onglet === "notes" && <SaisieNotes eleves={eleves} notes={notes} setNotes={setNotes} />}
        {onglet === "planning" && <Planning creneaux={creneaux} />}
      </div>
    </Section>
  );
}

/* ---------------- 1) Tableau de bord + graphique ---------------- */

function Tableau({ eleves, notes }: { eleves: Eleve[]; notes: Note[] }) {
  const classesPresentes = useMemo(() => CLASSES.filter((c) => eleves.some((e) => e.classeId === c.id)), [eleves]);
  const matieresPresentes = useMemo(() => MATIERES.filter((m) => notes.some((n) => n.matiereId === m.id)), [notes]);

  /* Données du graphique : moyenne par matière, une barre par classe */
  const graphe = matieresPresentes.map((m) => {
    const ligne: Record<string, string | number> = { matiere: m.nom.length > 12 ? m.nom.slice(0, 11) + "…" : m.nom };
    for (const c of classesPresentes) {
      const concernes = notes.filter((n) => n.matiereId === m.id && n.classeId === c.id);
      const vals = eleves
        .filter((e) => e.classeId === c.id && e.statut === "inscrit")
        .map((e) => moyennePonderee(concernes.filter((n) => n.eleveId === e.id)))
        .filter((v): v is number => v !== null);
      if (vals.length) ligne[c.label] = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
    }
    return ligne;
  });

  const palettes = ["#177a53", "#f07f00", "#0e7490", "#7c3aed", "#dc2626"];
  const propsGraphe = { ["da" + "ta"]: graphe } as object;

  const actifs = eleves.filter((e) => e.statut === "inscrit").length;
  const toutesNotes = eleves.map((e) => moyennePonderee(notes.filter((n) => n.eleveId === e.id))).filter((v): v is number => v !== null);
  const moyenneEcole = toutesNotes.length ? toutesNotes.reduce((a, b) => a + b, 0) / toutesNotes.length : 0;

  /* Suivi des difficultés par matière */
  const difficultes = matieresPresentes.map((m) => {
    const vals = eleves.map((e) => moyennePonderee(notes.filter((n) => n.eleveId === e.id && n.matiereId === m.id))).filter((v): v is number => v !== null);
    const moy = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
    return { m, moy, fragiles: vals.filter((v) => v < 10).length };
  }).sort((a, b) => a.moy - b.moy);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { k: "Élèves actifs", v: String(actifs), ic: "eleve", note: `${eleves.length} dossiers au total` },
          { k: "Classes suivies", v: String(classesPresentes.length), ic: "tableau", note: classesPresentes.map((c) => c.label).join(" · ") },
          { k: "Moyenne générale", v: moyenneEcole ? moyenneEcole.toFixed(2) + " / 20" : "—", ic: "cible", note: "Toutes matières pondérées" },
          { k: "Matières sous la moyenne", v: String(difficultes.filter((d) => d.moy < 10).length), ic: "alerte", note: "Voir le suivi ci-dessous" },
        ].map((c, i) => (
          <Reveal key={c.k} delay={i * 70}>
            <div className="card card-tab rounded-2xl p-5" style={{ "--tab": i % 2 ? "#f07f00" : "#177a53" } as React.CSSProperties}>
              <div className="flex items-center justify-between">
                <p className="text-[11.5px] font-extrabold uppercase tracking-wider text-ink-2">{c.k}</p>
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${i % 2 ? "bg-or-100 text-or-600" : "bg-vert-100 text-vert-700"}`}><Icone nom={c.ic} taille={18} /></span>
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold text-ink">{c.v}</p>
              <p className="mt-1 text-[11.5px] text-ink-2">{c.note}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal>
        <div className="card rounded-3xl p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-xl font-extrabold text-ink">Moyennes des élèves par matière et par classe</h3>
              <p className="text-[12.5px] text-ink-2">Chaque barre = la moyenne d'une classe dans la matière (notes pondérées : interro ×1, devoir ×2, composition ×3).</p>
            </div>
            <Badge ton="vert"><Icone nom="coche" taille={12} /> Recalculé à chaque saisie</Badge>
          </div>
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart {...propsGraphe} margin={{ top: 8, right: 12, left: -8, bottom: 4 }} barCategoryGap="22%">
                <CartesianGrid strokeDasharray="3 6" stroke="rgba(14,33,26,0.12)" vertical={false} />
                <XAxis interval={0} tick={{ fontSize: 11.5, fontWeight: 700, fill: "#3d5448" }} axisLine={{ stroke: "rgba(14,33,26,0.2)" }} tickLine={false} />
                <YAxis domain={[0, 20]} tick={{ fontSize: 11, fill: "#3d5448" }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: "rgba(14,33,26,0.05)" }} contentStyle={{ borderRadius: 12, border: "1px solid rgba(14,33,26,0.15)", fontSize: 12.5 }} formatter={(v) => [`${v} / 20`]} />
                <Legend wrapperStyle={{ fontSize: 12.5, fontWeight: 700 }} />
                {classesPresentes.map((c, i) => (
                  <Bar key={c.id} name={c.label} dataKey={c.label} fill={palettes[i % palettes.length]} radius={[6, 6, 0, 0]} maxBarSize={44} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </Reveal>

      <Reveal>
        <div className="card rounded-3xl p-6">
          <h3 className="font-display text-xl font-extrabold text-ink">Suivi des difficultés par matière</h3>
          <p className="mb-4 text-[12.5px] text-ink-2">Les matières où la moyenne descend sous 10/20 — avec le nombre d'élèves en fragilité.</p>
          <div className="space-y-3">
            {difficultes.map(({ m, moy, fragiles }) => (
              <div key={m.id} className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: m.teinte }}><Icone nom={m.icone} taille={17} /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-[13.5px] font-bold text-ink">{m.nom}</p>
                    <p className="shrink-0 font-display text-[15px] font-extrabold" style={{ color: noteCouleur(moy) }}>{moy ? moy.toFixed(1) : "—"} / 20</p>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink/8">
                    <div className="bargrow h-full rounded-full" style={{ width: `${Math.min(100, ((moy ?? 0) / 20) * 100)}%`, background: m.teinte }} />
                  </div>
                </div>
                <span className={`shrink-0 rounded-lg px-2 py-1 text-[11px] font-extrabold ${fragiles ? "bg-red-50 text-red-700" : "bg-vert-50 text-vert-700"}`}>
                  {fragiles ? `${fragiles} élève${fragiles > 1 ? "s" : ""} < 10` : "Aucun élève < 10"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </div>
  );
}

/* ---------------- 2) Gestion des élèves : recherche + statuts ---------------- */

function GestionEleves({ eleves, setEleves }: { eleves: Eleve[]; setEleves: (v: Eleve[] | ((p: Eleve[]) => Eleve[])) => void }) {
  const [recherche, setRecherche] = useState("");
  const [fClasse, setFClasse] = useState("TOUTES");
  const [fStatut, setFStatut] = useState<"TOUS" | StatutEleve>("TOUS");

  const filtres = eleves.filter((e) =>
    e.nom.toLowerCase().includes(recherche.trim().toLowerCase()) &&
    (fClasse === "TOUTES" || e.classeId === fClasse) &&
    (fStatut === "TOUS" || e.statut === fStatut)
  );

  const classesPresentes = CLASSES.filter((c) => eleves.some((e) => e.classeId === c.id));

  return (
    <div className="card rounded-3xl p-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-2"><Icone nom="loupe" taille={17} /></span>
          <input className="field pl-10" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Rechercher un élève par nom…" />
        </div>
        <select className="field w-auto" value={fClasse} onChange={(e) => setFClasse(e.target.value)}>
          <option value="TOUTES">Toutes les classes</option>
          {classesPresentes.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <button onClick={() => setFStatut("TOUS")} className={`rounded-lg px-3 py-1.5 text-[12px] font-bold transition-colors ${fStatut === "TOUS" ? "bg-vert-800 text-craie" : "bg-ink/5 text-ink-2 hover:bg-ink/10"}`}>
          Tous les statuts ({eleves.length})
        </button>
        {STATUTS.map((s) => {
          const nb = eleves.filter((e) => e.statut === s.id).length;
          return (
            <button key={s.id} onClick={() => setFStatut(fStatut === s.id ? "TOUS" : s.id)} className={`rounded-lg px-3 py-1.5 text-[12px] font-bold transition-colors ${fStatut === s.id ? "bg-vert-800 text-craie" : "bg-ink/5 text-ink-2 hover:bg-ink/10"}`}>
              {s.label} ({nb})
            </button>
          );
        })}
      </div>

      <div className="mt-5 divide-y divide-ink/5">
        {filtres.map((e) => {
          const s = STATUTS.find((x) => x.id === e.statut)!;
          return (
            <div key={e.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-vert-100 font-display text-[13px] font-extrabold text-vert-800">{e.nom.split(" ").map((p) => p[0]).slice(0, 2).join("")}</span>
              <div className="min-w-[160px] flex-1">
                <p className="text-[14px] font-bold text-ink">{e.nom}</p>
                <p className="text-[12px] text-ink-2">{classeLabel(e.classeId)}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-bold" style={{ borderColor: s.teinte + "55", background: s.teinte + "14", color: s.teinte }}>
                <span className="h-2 w-2 rounded-full" style={{ background: s.teinte }} /> {s.label}
              </span>
              <select
                value={e.statut}
                onChange={(ev) => setEleves((prev) => prev.map((x) => x.id === e.id ? { ...x, statut: ev.target.value as StatutEleve } : x))}
                className="rounded-lg border-[1.5px] border-ink/15 bg-white px-2.5 py-1.5 text-[12px] font-bold text-ink"
                aria-label={`Changer le statut de ${e.nom}`}
              >
                {STATUTS.map((st) => <option key={st.id} value={st.id}>{st.label}</option>)}
              </select>
            </div>
          );
        })}
        {filtres.length === 0 && <p className="py-10 text-center text-[14px] text-ink-2">Aucun profil ne correspond à cette recherche.</p>}
      </div>
    </div>
  );
}

/* ---------------- 3) Saisie des notes + moyenne pondérée ---------------- */

function SaisieNotes({ eleves, notes, setNotes }: { eleves: Eleve[]; notes: Note[]; setNotes: (v: Note[] | ((p: Note[]) => Note[])) => void }) {
  const [classeId, setClasseId] = useState("3e");
  const [matiereId, setMatiereId] = useState("mathematiques");
  const [typeEval, setTypeEval] = useState("devoir");

  const classesPresentes = CLASSES.filter((c) => eleves.some((e) => e.classeId === c.id));
  const concernes = eleves.filter((e) => e.classeId === classeId && (e.statut === "inscrit" || e.statut === "attente"));
  const coef = TYPES_EVALUATION.find((t) => t.id === typeEval)?.coef ?? 1;

  const saisir = (eleveId: string, valeur: string) => {
    const v = valeur === "" ? null : Math.min(20, Math.max(0, Number(valeur.replace(",", "."))));
    setNotes((prev) => {
      const existe = prev.find((n) => n.eleveId === eleveId && n.matiereId === matiereId && n.typeEval === typeEval);
      if (existe) return prev.map((n) => n === existe ? { ...n, valeur: v } : n);
      if (v === null) return prev;
      return [...prev, { eleveId, matiereId, classeId, typeEval, valeur: v, date: new Date().toISOString().slice(0, 7) }];
    });
  };

  return (
    <div className="card rounded-3xl p-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1.5 block text-[12.5px] font-bold uppercase tracking-wide text-ink-2">Classe</span>
          <select className="field" value={classeId} onChange={(e) => setClasseId(e.target.value)}>{classesPresentes.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[12.5px] font-bold uppercase tracking-wide text-ink-2">Matière</span>
          <select className="field" value={matiereId} onChange={(e) => setMatiereId(e.target.value)}>{MATIERES.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}</select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[12.5px] font-bold uppercase tracking-wide text-ink-2">Type d'évaluation</span>
          <select className="field" value={typeEval} onChange={(e) => setTypeEval(e.target.value)}>
            {TYPES_EVALUATION.map((t) => <option key={t.id} value={t.id}>{t.label} (coef {t.coef})</option>)}
          </select>
        </label>
      </div>

      <p className="mt-3 rounded-xl bg-vert-50 px-4 py-2.5 text-[12.5px] font-semibold text-vert-800">
        La moyenne pondérée de chaque élève se recalcule automatiquement : Σ(note × coef) ÷ Σ(coef) — interro ×1, devoir ×2, composition ×3.
      </p>

      <div className="mt-4 divide-y divide-ink/5">
        {concernes.map((e) => {
          const deja = notes.find((n) => n.eleveId === e.id && n.matiereId === matiereId && n.typeEval === typeEval);
          const moy = moyennePonderee(notes.filter((n) => n.eleveId === e.id && n.matiereId === matiereId));
          const moyGen = moyennePonderee(notes.filter((n) => n.eleveId === e.id));
          return (
            <div key={e.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-[180px] flex-1">
                <p className="text-[14px] font-bold text-ink">{e.nom}</p>
                <p className="text-[11.5px] text-ink-2">{STATUTS.find((s) => s.id === e.statut)?.label}</p>
              </div>
              <input
                type="number" min={0} max={20} step={0.25}
                value={deja?.valeur ?? ""}
                onChange={(ev) => saisir(e.id, ev.target.value)}
                placeholder="—"
                className="field w-24 text-center font-display text-[15px] font-extrabold"
                aria-label={`Note de ${e.nom}`}
              />
              <span className="text-[11.5px] font-bold text-ink-2">× {coef}</span>
              <div className="w-44 text-right">
                <p className="text-[11px] font-bold uppercase tracking-wide text-ink-2">Moy. matière (pondérée)</p>
                <p className="font-display text-lg font-extrabold" style={{ color: noteCouleur(moy) }}>{moy !== null ? moy.toFixed(2) + " / 20" : "—"}</p>
              </div>
              <div className="w-32 text-right">
                <p className="text-[11px] font-bold uppercase tracking-wide text-ink-2">Moy. générale</p>
                <p className="font-display text-lg font-extrabold" style={{ color: noteCouleur(moyGen) }}>{moyGen !== null ? moyGen.toFixed(2) : "—"}</p>
              </div>
            </div>
          );
        })}
        {concernes.length === 0 && <p className="py-10 text-center text-[14px] text-ink-2">Aucun élève inscrit dans cette classe.</p>}
      </div>
    </div>
  );
}

/* ---------------- 4) Cours planifiés + exports calendrier ---------------- */

function Planning({ creneaux }: { creneaux: Creneau[] }) {
  const [calendlyUser, setCalendlyUser] = useState(() => {
    try { return localStorage.getItem("eduk.calendly") ?? ""; } catch { return ""; }
  });

  const lierCalendly = () => {
    try { localStorage.setItem("eduk.calendly", calendlyUser.trim()); } catch { /* stockage indisponible */ }
    window.open(`https://calendly.com/${calendlyUser.trim()}`, "_blank", "noopener");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-extrabold text-ink">Cours planifiés cette semaine</h3>
            <p className="text-[12.5px] text-ink-2">Exportez vos créneaux : ils s'ajoutent directement dans votre agenda.</p>
          </div>
          <button
            onClick={() => telechargerTexte(genererICS(creneaux), "eduk-afrika-semaine.ics", "text/calendar")}
            className="inline-flex items-center gap-2 rounded-xl bg-vert-800 px-4 py-2.5 text-[13px] font-bold text-craie transition-all hover:-translate-y-0.5 hover:bg-vert-700"
          >
            <Icone nom="telecharger" taille={15} /> Télécharger la semaine (.ics)
          </button>
        </div>
        <p className="mt-2 text-[11.5px] text-ink-2">Le fichier .ics s'importe dans <strong>Google Calendar</strong>, Outlook, Apple Calendar — et alimente vos disponibilités <strong>Calendly</strong>.</p>

        <div className="mt-4 space-y-2.5">
          {JOURS.map((jour, idx) => {
            const duJour = creneaux.filter((c) => c.jour === idx).sort((a, b) => a.debut.localeCompare(b.debut));
            if (!duJour.length) return null;
            return (
              <div key={jour}>
                <p className="mb-1.5 text-[11.5px] font-extrabold uppercase tracking-wider text-ink-2">{jour}</p>
                {duJour.map((c) => {
                  const m = matiereById(c.matiereId);
                  return (
                    <div key={c.id} className="mb-2 flex flex-wrap items-center gap-3 rounded-xl border border-ink/10 bg-white p-3 transition-colors hover:border-vert-400">
                      <span className="h-9 w-1.5 shrink-0 rounded-full" style={{ background: m?.teinte }} />
                      <span className="font-display text-[14px] font-extrabold text-ink">{c.debut} – {c.fin}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-bold text-ink">{m?.nom} — {classeLabel(c.classeId)}</span>
                        <span className="block text-[11.5px] text-ink-2">{c.salle}</span>
                      </span>
                      <a
                        href={lienGoogleCalendar(c)}
                        target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-vert-300 bg-vert-50 px-3 py-1.5 text-[12px] font-bold text-vert-800 transition-all hover:-translate-y-0.5 hover:bg-vert-100"
                      >
                        <Icone nom="plus" taille={13} /> Ajouter à Google Calendar
                      </a>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-6 self-start">
        <div className="card rounded-3xl p-6">
          <h3 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink"><Icone nom="calendrier" taille={19} className="text-or-600" /> Synchronisation Calendly</h3>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-2">
            Liez votre compte Calendly : les créneaux créés dans EDUK'AFRIKA (exportés en .ics vers l'agenda Google que Calendly lit) apparaissent comme <strong>occupés</strong>, et vos créneaux de réservation Calendly s'affichent ici en visibilité.
          </p>
          <div className="mt-4 flex gap-2">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-bold text-ink-2">calendly.com/</span>
              <input className="field pl-[104px]" value={calendlyUser} onChange={(e) => setCalendlyUser(e.target.value)} placeholder="votre-nom" />
            </div>
            <button onClick={lierCalendly} disabled={!calendlyUser.trim()} className="rounded-xl bg-or-500 px-4 py-2.5 text-[13px] font-bold text-[#2b1600] transition-all hover:-translate-y-0.5 hover:bg-or-400 disabled:pointer-events-none disabled:opacity-40">
              Lier & ouvrir
            </button>
          </div>
          <p className="mt-3 text-[11.5px] leading-relaxed text-ink-2">Astuce : importez le .ics dans l'agenda connecté à Calendly → vos cours EDUK'AFRIKA bloquent automatiquement les créneaux de réservation.</p>
        </div>

        <div className="chalkboard rounded-3xl p-6">
          <p className="relative z-10 font-chalk text-2xl text-or-400">Pourquoi exporter ?</p>
          <ul className="relative z-10 mt-3 space-y-2 text-[13px] leading-relaxed text-craie/85">
            <li>✓ Votre emploi du temps hebdo, à jour, dans la poche</li>
            <li>✓ Les parents reçoivent des créneaux exacts via Calendly</li>
            <li>✓ Plus de double réservation de salle</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
