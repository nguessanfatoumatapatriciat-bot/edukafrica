import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { SUJETS_SEED, MATIERES, matiereById, type Sujet } from "../data";
import { useStock, telecharge } from "../lib";
import { Section, TitreSection, Badge, Icone, Bouton, Reveal } from "../components";

export default function Examens() {
  const [sujets] = useStock<Sujet[]>("sujets", SUJETS_SEED);
  const [fExamen, setFExamen] = useState<"TOUS" | "BEPC" | "BAC">("TOUS");
  const [fAnnee, setFAnnee] = useState("TOUTES");
  const [fSerie, setFSerie] = useState("TOUTES");
  const [fMatiere, setFMatiere] = useState("TOUTES");

  const annees = useMemo(() => [...new Set(sujets.map((s) => s.annee))].sort((a, b) => b - a), [sujets]);
  const filtres = sujets.filter((s) =>
    (fExamen === "TOUS" || s.examen === fExamen) &&
    (fAnnee === "TOUTES" || s.annee === Number(fAnnee)) &&
    (fSerie === "TOUTES" || s.serie === fSerie) &&
    (fMatiere === "TOUTES" || s.matiereId === fMatiere)
  ).sort((a, b) => b.annee - a.annee);

  const enLigne = sujets.filter((s) => s.fichier).length;

  return (
    <Section>
      <TitreSection
        surtitre="S'entraîner sur du réel"
        titre={<>Anciens sujets <span className="text-vert-700">BEPC & BAC</span></>}
        texte="Structure officielle : Année → Examen → Série → Matière. Chaque fiche indique sa source ; un fichier n'apparaît que s'il a été réellement téléversé par l'école. Aucun sujet fictif présenté comme officiel — c'est la règle n°1 du site."
      />

      <Reveal>
        <div className="mb-8 grid gap-3 rounded-2xl border border-red-200 bg-red-50/70 p-5 text-[13px] leading-relaxed text-red-900 md:grid-cols-3">
          <p className="flex gap-2.5"><Icone nom="bouclier" taille={17} className="mt-0.5 shrink-0" /><span><strong>Sujets authentiques uniquement.</strong> Seuls des documents réellement téléversés (PDF ou scan) sont affichés comme sujets.</span></p>
          <p className="flex gap-2.5"><Icone nom="doc" taille={17} className="mt-0.5 shrink-0" /><span><strong>Source & année mentionnées</strong> pour chaque fiche — ici, archives officielles DECO fournies par les écoles partenaires.</span></p>
          <p className="flex gap-2.5"><Icone nom="alerte" taille={17} className="mt-0.5 shrink-0" /><span><strong>Sans corrigé officiel :</strong> la mention « Corrigé officiel non disponible » est affichée — jamais un faux corrigé.</span></p>
        </div>
      </Reveal>

      <Reveal className="mb-6">
        <div className="card flex flex-wrap items-center gap-2 rounded-2xl p-4">
          <span className="mr-1 flex items-center gap-2 text-[12.5px] font-extrabold uppercase tracking-wide text-ink-2"><Icone nom="loupe" taille={15} /> Filtrer</span>
          {[
            { v: fExamen, set: (x: string) => setFExamen(x as typeof fExamen), opts: ["TOUS", "BEPC", "BAC"] },
            { v: fAnnee, set: setFAnnee, opts: ["TOUTES", ...annees.map(String)] },
            { v: fSerie, set: setFSerie, opts: ["TOUTES", "A", "C", "D"] },
            { v: fMatiere, set: setFMatiere, opts: ["TOUTES", ...MATIERES.map((m) => m.id)] },
          ].map((f, i) => (
            <div key={i} className="flex flex-wrap gap-1">
              {f.opts.map((o) => {
                const label = o === "TOUTES" ? "Toutes" : o === "TOUS" ? "Tous" : (MATIERES.find((m) => m.id === o)?.nom ?? o);
                const actif = f.v === o;
                return (
                  <button key={o} onClick={() => f.set(o)} className={`rounded-lg px-2.5 py-1.5 text-[12px] font-bold transition-all ${actif ? "bg-vert-800 text-craie shadow" : "bg-ink/5 text-ink-2 hover:bg-ink/10"}`}>{label}</button>
                );
              })}
              {i < 3 && <span className="mx-1 self-center text-ink/20">·</span>}
            </div>
          ))}
          <span className="ml-auto text-[12.5px] font-bold text-ink-2">{filtres.length} fiche{filtres.length > 1 ? "s" : ""} · {enLigne} fichier{enLigne > 1 ? "s" : ""} en ligne</span>
        </div>
      </Reveal>

      {filtres.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-ink/20 bg-white/60 p-12 text-center">
          <p className="font-display text-xl font-bold text-ink">Aucune fiche pour cette combinaison</p>
          <p className="mt-2 text-[14px] text-ink-2">Élargis les filtres — ou demande à ton école de téléverser ce sujet depuis la page Administration : il apparaîtra ici instantanément, avec sa source.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtres.map((s, i) => {
            const m = matiereById(s.matiereId);
            return (
              <Reveal key={s.id} delay={(i % 2) * 70}>
                <article className="card card-tab flex h-full flex-col rounded-2xl p-5" style={{ "--tab": m?.teinte } as React.CSSProperties}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="font-display text-3xl font-extrabold" style={{ color: m?.teinte }}>{s.annee}</span>
                      <div>
                        <p className="font-display text-[16px] font-extrabold leading-tight text-ink">{s.examen}{s.serie ? ` — Série ${s.serie}` : ""}</p>
                        <p className="text-[12.5px] font-bold text-ink-2">{m?.nom}</p>
                      </div>
                    </div>
                    {s.fichier ? (
                      <Badge ton="vert"><Icone nom="coche" taille={12} /> Sujet en ligne</Badge>
                    ) : (
                      <Badge ton="neutre"><Icone nom="horloge" taille={12} /> Numérisation en cours</Badge>
                    )}
                  </div>
                  <div className="mt-4 flex-1 space-y-1.5 text-[12.5px] text-ink-2">
                    <p className="flex items-center gap-2"><Icone nom="calendrier" taille={14} className="shrink-0 text-ink/40" /> {s.session}</p>
                    <p className="flex items-center gap-2"><Icone nom="bouclier" taille={14} className="shrink-0 text-ink/40" /> {s.source}</p>
                    <p className="flex items-center gap-2">
                      <Icone nom="doc" taille={14} className="shrink-0 text-ink/40" />
                      {s.corrigeOfficiel
                        ? "Corrigé officiel inclus avec le sujet"
                        : <span className="font-bold text-or-700">Corrigé officiel non disponible</span>}
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink/8 pt-4">
                    {s.fichier ? (
                      <Bouton onClick={() => telecharge(s.fichier!.contenu, s.fichier!.nom)} className="!px-4 !py-2 !text-[13px]"><Icone nom="telecharger" taille={15} /> Télécharger le sujet</Bouton>
                    ) : (
                      <span className="rounded-lg bg-ink/5 px-3 py-2 text-[12px] font-bold text-ink-2">Fiche d'archive — le fichier sera publié dès sa numérisation réelle par l'école</span>
                    )}
                    <Link to={`/profs/${s.matiereId}`} className="ml-auto inline-flex items-center gap-1.5 text-[12.5px] font-bold transition-colors hover:text-or-600" style={{ color: m?.teinte }}>
                      Réviser avec le Prof IA <Icone nom="fleche" taille={14} />
                    </Link>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      )}

      <Reveal className="mt-10">
        <div className="chalkboard rounded-3xl p-8 sm:p-10">
          <div className="relative z-10 grid items-center gap-6 md:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="font-chalk text-2xl text-or-400">Votre école possède des archives ?</p>
              <h3 className="mt-1 font-display text-2xl font-extrabold text-craie sm:text-3xl">Publiez un sujet réel en 30 secondes</h3>
              <p className="mt-3 text-[14px] leading-relaxed text-craie/80">Depuis la page Administration, un responsable scanne le sujet officiel (PDF ou image), renseigne l'année, l'examen, la série, la matière et la source — et la fiche devient téléchargeable ici, immédiatement, avec la mention de son origine.</p>
            </div>
            <div className="flex md:justify-end"><Bouton to="/admin" variante="or"><Icone nom="deposer" taille={17} /> Téléverser un sujet réel</Bouton></div>
          </div>
        </div>
      </Reveal>
    </Section>
  );
}
