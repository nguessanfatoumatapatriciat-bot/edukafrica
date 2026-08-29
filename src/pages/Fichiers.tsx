import { useRef, useState } from "react";
import { MATIERES, matiereById, DOCS_OFFICIELS_SEED, classeLabel, type DocOfficiel } from "../data";
import { useStock, typeFichier, tailleLisible, telecharge, vignette, LIMITE_ANALYSE_MO } from "../lib";
import { validerFichier } from "../analyse";
import { Section, TitreSection, Badge, Icone, Champ, Reveal } from "../components";

interface FichierEleve { id: string; nom: string; type: string; taille: number; matiereId: string; date: string; contenu?: string; }

export default function Fichiers() {
  const [onglet, setOnglet] = useState<"perso" | "officiel">("perso");
  const [fichiers, setFichiers] = useStock<FichierEleve[]>("fichiers", []);
  const [docs] = useStock<DocOfficiel[]>("docsOfficiels", DOCS_OFFICIELS_SEED);
  const [matiereId, setMatiereId] = useState("mathematiques");
  const [erreur, setErreur] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const ajouter = async (liste: FileList | null) => {
    if (!liste) return;
    setErreur("");
    const nouveaux: FichierEleve[] = [];
    const refus: string[] = [];
    for (const f of Array.from(liste)) {
      const err = validerFichier(f);
      if (err) { refus.push(err); continue; }
      /* Vignette compacte : l'historique tient dans le stockage local, quelle que soit la taille d'origine */
      const contenu = typeFichier(f.name, f.type) === "image" ? await vignette(f, 640, 0.65) : undefined;
      nouveaux.push({
        id: String(Date.now()) + Math.random().toString(36).slice(2, 6),
        nom: f.name, type: f.type, taille: f.size, matiereId,
        date: new Date().toLocaleDateString("fr-FR"),
        contenu,
      });
      if (!contenu) refus.push(`« ${f.name} » : ${typeFichier(f.name, f.type) === "image" ? "l'aperçu n'a pas pu être généré, mais le fichier reste analysable par les Profs IA." : "les documents et vidéos ne sont pas conservés dans cette démo — envoie-les directement dans le chat d'un Prof IA pour les analyser."}`);
    }
    if (refus.length) setErreur(refus.join(" "));
    setFichiers((prev) => [...nouveaux, ...prev]);
  };

  const parMatiere = MATIERES.map((m) => ({ m, liste: fichiers.filter((f) => f.matiereId === m.id) })).filter((g) => g.liste.length > 0);

  return (
    <Section>
      <TitreSection surtitre="Bien rangé, bien révisé" titre={<>Mes fichiers & <span className="text-vert-700">documents de cours</span></>} />

      <Reveal className="mb-8">
        <div className="grid gap-3 rounded-2xl border border-or-200 bg-or-50 p-5 text-[13px] leading-relaxed text-or-800 md:grid-cols-2">
          <p className="flex items-start gap-2"><Icone nom="eleve" taille={17} className="mt-0.5 shrink-0" /><span><strong>Tes fichiers (usage privé)</strong> : photos d'exercices classées par matière et par date. Formats : JPG, JPEG, PNG, WEBP, PDF, DOCX, MP4 — {LIMITE_ANALYSE_MO} Mo max par fichier.</span></p>
          <p className="flex items-start gap-2"><Icone nom="bouclier" taille={17} className="mt-0.5 shrink-0" /><span><strong>Documents officiels (lecture seule)</strong> : contenus vérifiés gérés par l'administration — strictement séparés de tes uploads, tu ne peux pas les modifier.</span></p>
        </div>
      </Reveal>

      <div className="mb-6 flex gap-1.5 rounded-xl bg-ink/5 p-1">
        <button onClick={() => setOnglet("perso")} className={`flex-1 rounded-lg px-4 py-2.5 text-[14px] font-bold transition-colors ${onglet === "perso" ? "bg-vert-800 text-craie" : "text-ink-2 hover:text-ink"}`}>Mes fichiers ({fichiers.length})</button>
        <button onClick={() => setOnglet("officiel")} className={`flex-1 rounded-lg px-4 py-2.5 text-[14px] font-bold transition-colors ${onglet === "officiel" ? "bg-vert-800 text-craie" : "text-ink-2 hover:text-ink"}`}>Documents officiels ({docs.length})</button>
      </div>

      {onglet === "perso" ? (
        <>
          <Reveal className="mb-6">
            <div className="card rounded-2xl p-5">
              <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
                <Champ label="Classer dans la matière">
                  <select className="field" value={matiereId} onChange={(e) => setMatiereId(e.target.value)}>
                    {MATIERES.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}
                  </select>
                </Champ>
                <input ref={inputRef} type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,.mp4" className="hidden" onChange={(e) => { ajouter(e.target.files); e.target.value = ""; }} />
                <button onClick={() => inputRef.current?.click()} className="inline-flex h-[42px] items-center gap-2 rounded-xl bg-or-500 px-5 font-bold text-[#2b1600] transition-all hover:-translate-y-0.5 hover:bg-or-400">
                  <Icone nom="deposer" taille={17} /> Téléverser
                </button>
              </div>
              {erreur && <p className="mt-3 flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-[12.5px] font-semibold text-red-800"><Icone nom="alerte" taille={15} className="mt-0.5 shrink-0" /> {erreur}</p>}
            </div>
          </Reveal>

          {parMatiere.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-ink/20 bg-white/50 p-12 text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-ink/5 text-ink-2"><Icone nom="dossier" taille={30} /></span>
              <p className="mt-4 font-display text-xl font-bold text-ink">Aucun fichier pour l'instant</p>
              <p className="mx-auto mt-2 max-w-md text-[14px] text-ink-2">Prends en photo un exercice ou ton cours manuscrit, et retrouve-le ici classé par matière. Tu peux aussi le joindre directement dans le chat d'un Prof IA : il le lira et t'aidera étape par étape.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {parMatiere.map(({ m, liste }) => (
                <Reveal key={m.id}>
                  <h3 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-ink">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg text-white" style={{ background: m.teinte }}><Icone nom={m.icone} taille={16} /></span>
                    {m.nom} <span className="text-[13px] font-body font-semibold text-ink-2">({liste.length})</span>
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {liste.map((f) => {
                      const t = typeFichier(f.nom, f.type);
                      return (
                        <div key={f.id} className="card rounded-xl p-4">
                          {t === "image" && f.contenu ? (
                            <img src={f.contenu} alt={f.nom} className="mb-3 h-32 w-full rounded-lg border border-ink/10 object-cover" />
                          ) : (
                            <div className="mb-3 flex h-32 items-center justify-center rounded-lg bg-ink/5"><Icone nom={t === "video" ? "oeil" : "doc"} taille={34} className="text-ink-2" /></div>
                          )}
                          <p className="truncate text-[13.5px] font-bold text-ink" title={f.nom}>{f.nom}</p>
                          <p className="mt-0.5 text-[11.5px] text-ink-2">{tailleLisible(f.taille)} · déposé le {f.date}</p>
                          <div className="mt-3 flex gap-2">
                            {f.contenu && <button onClick={() => telecharge(f.contenu!, f.nom)} className="flex items-center gap-1.5 rounded-lg bg-vert-800 px-3 py-1.5 text-[12px] font-bold text-craie hover:bg-vert-700"><Icone nom="telecharger" taille={13} /> Ouvrir</button>}
                            <button onClick={() => setFichiers((prev) => prev.filter((x) => x.id !== f.id))} className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-[12px] font-bold text-red-700 hover:bg-red-50"><Icone nom="corbeille" taille={13} /> Supprimer</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Reveal>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {docs.map((d, i) => {
            const m = matiereById(d.matiereId);
            return (
              <article key={d.id} className="card card-tab rounded-2xl p-5" style={{ transitionDelay: `${(i % 2) * 80}ms`, "--tab": m?.teinte } as React.CSSProperties}>
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl text-white" style={{ background: m?.teinte }}><Icone nom={m?.icone ?? "doc"} taille={22} /></span>
                  <Badge ton="vert"><Icone nom="bouclier" taille={12} /> Géré par l'administration</Badge>
                </div>
                <h3 className="mt-3 font-display text-[17px] font-bold leading-snug text-ink">{d.titre}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">{d.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge ton="neutre">{m?.nom}</Badge>
                  {d.niveaux.map((n) => <Badge key={n} ton="neutre">{classeLabel(n)}</Badge>)}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-ink/8 pt-3">
                  <span className="text-[11.5px] text-ink-2">{d.editeur}</span>
                  {d.fichier ? (
                    <button onClick={() => telecharge(d.fichier!.contenu, d.fichier!.nom)} className="inline-flex items-center gap-1.5 rounded-lg bg-vert-800 px-3.5 py-2 text-[12.5px] font-bold text-craie hover:bg-vert-700"><Icone nom="telecharger" taille={14} /> Télécharger</button>
                  ) : (
                    <Badge ton="neutre">Document de référence — fichier à venir</Badge>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </Section>
  );
}
