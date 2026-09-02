import { useState } from "react";
import { MATIERES, matiereById, classeLabel } from "../data";
import { useStock } from "../lib";
import { Section, TitreSection, Badge, Icone, Bouton, Champ, Reveal } from "../components";

interface Tache { id: string; jour: string; matiereId: string; titre: string; minutes: number; type: "revision" | "devoir"; fait: boolean; }

const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

export default function Planner() {
  const [taches, setTaches] = useStock<Tache[]>("planner", []);
  const [profil] = useStock<{ classeId: string | null }>("profil", { classeId: null });
  const [jour, setJour] = useState(JOURS[0]);
  const [matiereId, setMatiereId] = useState("mathematiques");
  const [type, setType] = useState<"revision" | "devoir">("revision");
  const [titre, setTitre] = useState("");
  const [minutes, setMinutes] = useState(30);

  const ajouter = () => {
    if (!titre.trim()) return;
    setTaches((p) => [...p, { id: String(Date.now()), jour, matiereId, titre: titre.trim(), minutes, type, fait: false }]);
    setTitre("");
  };

  const totalMin = taches.filter((t) => !t.fait).reduce((s, t) => s + t.minutes, 0);
  const faites = taches.filter((t) => t.fait).length;

  return (
    <Section>
      <TitreSection
        surtitre={`Semaine d'un(e) élève de ${classeLabel(profil.classeId)}`}
        titre={<>Ma semaine de <span className="text-vert-700">révisions</span></>}
        texte="Répartir 30 minutes par matière vaut mieux qu'une nuit blanche avant le devoir. Ta semaine est enregistrée sur ton appareil — elle reste disponible même hors-ligne."
      />

      <Reveal className="mb-6">
        <div className="card grid gap-5 rounded-2xl p-5 sm:p-6 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <h3 className="font-display text-lg font-extrabold text-ink">Ajouter une tâche</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Champ label="Jour">
                <select className="field" value={jour} onChange={(e) => setJour(e.target.value)}>{JOURS.map((j) => <option key={j}>{j}</option>)}</select>
              </Champ>
              <Champ label="Matière">
                <select className="field" value={matiereId} onChange={(e) => setMatiereId(e.target.value)}>{MATIERES.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}</select>
              </Champ>
              <Champ label="Type">
                <div className="flex gap-1.5">
                  <button onClick={() => setType("revision")} className={`flex-1 rounded-lg border-[1.5px] px-3 py-2.5 text-[13px] font-bold transition-colors ${type === "revision" ? "border-vert-700 bg-vert-100 text-vert-800" : "border-ink/15 text-ink-2"}`}>Révision</button>
                  <button onClick={() => setType("devoir")} className={`flex-1 rounded-lg border-[1.5px] px-3 py-2.5 text-[13px] font-bold transition-colors ${type === "devoir" ? "border-or-500 bg-or-100 text-or-800" : "border-ink/15 text-ink-2"}`}>Devoir</button>
                </div>
              </Champ>
              <Champ label={`Durée prévue : ${minutes} min`}>
                <input type="range" min={15} max={180} step={15} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="mt-2.5 w-full accent-vert-700" />
              </Champ>
            </div>
            <div className="mt-3 flex gap-2">
              <input className="field flex-1" value={titre} onChange={(e) => setTitre(e.target.value)} onKeyDown={(e) => e.key === "Enter" && ajouter()} placeholder="Ex. : Refaire les exercices 5 à 9 p. 42 (équations)" />
              <Bouton onClick={ajouter} disabled={!titre.trim()}><Icone nom="plus" taille={16} /> Ajouter</Bouton>
            </div>
          </div>
          <div className="chalkboard flex flex-col justify-center rounded-2xl p-6 text-center">
            <p className="relative z-10 font-display text-4xl font-extrabold text-or-400">{Math.floor(totalMin / 60)} h {String(totalMin % 60).padStart(2, "0")}</p>
            <p className="relative z-10 text-[12px] font-bold uppercase tracking-wider text-craie/70">de travail encore prévu</p>
            <p className="relative z-10 mt-3 text-[13px] font-bold text-craie/85">{faites}/{taches.length} tâche{taches.length > 1 ? "s" : ""} cochée{faites > 1 ? "s" : ""}</p>
            <div className="relative z-10 mx-auto mt-2 h-2 w-40 overflow-hidden rounded-full bg-craie/15">
              <div className="h-full rounded-full bg-or-500 transition-all duration-500" style={{ width: taches.length ? `${(faites / taches.length) * 100}%` : "0%" }} />
            </div>
          </div>
        </div>
      </Reveal>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {JOURS.map((j, idx) => {
          const duJour = taches.filter((t) => t.jour === j);
          return (
            <Reveal key={j} delay={(idx % 4) * 60}>
              <div className="card h-full rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[16px] font-extrabold text-ink">{j}</h3>
                  {duJour.length > 0 && <Badge ton="neutre">{duJour.reduce((s, t) => s + t.minutes, 0)} min</Badge>}
                </div>
                {duJour.length === 0 ? (
                  <p className="mt-3 rounded-xl border border-dashed border-ink/15 px-3 py-4 text-center text-[12px] text-ink-2">Journée libre 🌿</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {duJour.map((t) => {
                      const m = matiereById(t.matiereId);
                      return (
                        <li key={t.id} className={`group flex items-start gap-2.5 rounded-xl border p-2.5 transition-all ${t.fait ? "border-vert-200 bg-vert-50 opacity-75" : "border-ink/10 bg-white hover:border-vert-400"}`}>
                          <button onClick={() => setTaches((p) => p.map((x) => x.id === t.id ? { ...x, fait: !x.fait } : x))} className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-[1.5px] transition-colors ${t.fait ? "border-vert-700 bg-vert-700 text-craie" : "border-ink/25 hover:border-vert-600"}`} aria-label="Cocher">
                            {t.fait && <Icone nom="coche" taille={12} />}
                          </button>
                          <div className="min-w-0 flex-1">
                            <p className={`text-[12.5px] font-bold leading-snug ${t.fait ? "text-ink-2 line-through" : "text-ink"}`}>{t.titre}</p>
                            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-bold" style={{ color: m?.teinte }}>
                              <span className="h-2 w-2 rounded-full" style={{ background: m?.teinte }} /> {m?.nom} · {t.minutes} min · {t.type === "devoir" ? "📝 devoir" : "📖 révision"}
                            </p>
                          </div>
                          <button onClick={() => setTaches((p) => p.filter((x) => x.id !== t.id))} className="opacity-0 transition-opacity group-hover:opacity-100" aria-label="Supprimer"><Icone nom="croix" taille={14} className="text-ink-2 hover:text-red-600" /></button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </Reveal>
          );
        })}
      </div>
    </Section>
  );
}
