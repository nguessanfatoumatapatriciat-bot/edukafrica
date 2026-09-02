import { useRef, useState } from "react";
import { CODES_PARENTS_SEED, ELEVES_DEMO, SUJETS_SEED, DOCS_OFFICIELS_SEED, MATIERES, matiereById, CLASSES, type CodeParent, type Sujet, type DocOfficiel, type SujetFichier } from "../data";
import { useStock, telecharge } from "../lib";
import { Section, TitreSection, Badge, Icone, Champ } from "../components";

const CODE_ADMIN = "EDUK-ADMIN";

function lireFichierBorne(f: File, limiteMo: number): Promise<string | undefined> {
  return new Promise((ok) => {
    if (f.size > limiteMo * 1024 * 1024) { ok(undefined); return; }
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => ok(undefined);
    r.readAsDataURL(f);
  });
}

export default function Admin() {
  const [session, setSession] = useStock<boolean>("adminSession", false);
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState("");

  if (!session) {
    return (
      <Section>
        <div className="mx-auto max-w-md">
          <TitreSection surtitre="Réservé à l'administration de l'école" titre={<>Page <span className="text-vert-700">d'administration</span></>} />
          <form
            onSubmit={(e) => { e.preventDefault(); if (code.trim().toUpperCase() === CODE_ADMIN) setSession(true); else setErreur("Code d'administration incorrect."); }}
            className="card rounded-2xl p-6"
          >
            <p className="text-[13.5px] leading-relaxed text-ink-2">Créer et désactiver les codes parents, associer chaque parent à son ou ses enfants, téléverser de vrais sujets d'examen et gérer les documents officiels de cours.</p>
            <Champ label="Code d'administration">
              <input type="password" className="field mt-1 font-bold tracking-widest" value={code} onChange={(e) => setCode(e.target.value)} placeholder="••••••••••" />
            </Champ>
            {erreur && <p className="mt-3 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-[13px] font-semibold text-red-800"><Icone nom="alerte" taille={15} /> {erreur}</p>}
            <button type="submit" className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-vert-800 px-5 py-3 text-[14.5px] font-bold text-craie transition-all hover:-translate-y-0.5 hover:bg-vert-700"><Icone nom="cadenas" taille={17} /> Ouvrir la console</button>
            <p className="mt-3 text-center text-[12px] text-ink-2">Démo : le code est <strong>EDUK-ADMIN</strong></p>
          </form>
        </div>
      </Section>
    );
  }
  return <ConsoleAdmin onSortie={() => setSession(false)} />;
}

function ConsoleAdmin({ onSortie }: { onSortie: () => void }) {
  const [onglet, setOnglet] = useState<"parents" | "sujets" | "docs">("parents");
  const [codes, setCodes] = useStock<CodeParent[]>("parents", CODES_PARENTS_SEED);
  const [sujets, setSujets] = useStock<Sujet[]>("sujets", SUJETS_SEED);
  const [docs, setDocs] = useStock<DocOfficiel[]>("docsOfficiels", DOCS_OFFICIELS_SEED);

  const [idf, setIdf] = useState("");
  const [enfantsSel, setEnfantsSel] = useState<string[]>([]);
  const [msgParents, setMsgParents] = useState("");
  const genererCode = () => "PA-" + new Date().getFullYear() + "-" + String(Math.floor(100 + Math.random() * 900));

  const creerCode = () => {
    if (!idf.trim() || enfantsSel.length === 0) { setMsgParents("⚠ Indiquez un téléphone/e-mail et sélectionnez au moins un enfant."); return; }
    const nouveau: CodeParent = { code: genererCode(), identifiant: idf.trim().toLowerCase(), enfants: enfantsSel, actif: true, creeLe: new Date().toISOString().slice(0, 10), passHash: null, essais: 0, bloqueJusqua: 0 };
    setCodes((prev) => [nouveau, ...prev]);
    setMsgParents(`✓ Code créé : ${nouveau.code} — transmettez-le à la famille avec son identifiant. La famille créera son mot de passe à la première connexion.`);
    setIdf(""); setEnfantsSel([]);
  };

  const [sAnnee, setSAnnee] = useState("2025");
  const [sExamen, setSExamen] = useState<"BEPC" | "BAC">("BEPC");
  const [sSerie, setSSerie] = useState<"" | "A" | "C" | "D">("");
  const [sMatiere, setSMatiere] = useState("mathematiques");
  const [sSession, setSSession] = useState("Session juin 2025");
  const [sSource, setSSource] = useState("DECO — sujet officiel");
  const [sFichier, setSFichier] = useState<SujetFichier | null>(null);
  const [msgSujets, setMsgSujets] = useState("");
  const fichierRef = useRef<HTMLInputElement>(null);

  const publierSujet = () => {
    if (!sFichier) { setMsgSujets("⚠ Un sujet ne peut être publié SANS fichier réel (PDF ou image scannée) : c'est la règle d'intégrité du projet."); return; }
    const nouveau: Sujet = {
      id: "u" + Date.now(), annee: Number(sAnnee), examen: sExamen, serie: sSerie || undefined,
      matiereId: sMatiere, session: sSession, source: sSource, fichier: sFichier, corrigeOfficiel: false,
      ajouteLe: new Date().toISOString().slice(0, 10),
    };
    setSujets((prev) => [nouveau, ...prev]);
    setMsgSujets(`✓ Sujet publié : ${sExamen}${sSerie ? " série " + sSerie : ""} ${sAnnee} — ${matiereById(sMatiere)?.nom}. Visible immédiatement côté élèves avec la mention « Corrigé officiel non disponible ».`);
    setSFichier(null);
  };

  const [dTitre, setDTitre] = useState("");
  const [dMatiere, setDMatiere] = useState("francais");
  const [dNiveaux, setDNiveaux] = useState<string[]>(["3e"]);
  const [dDesc, setDDesc] = useState("");
  const [dFichier, setDFichier] = useState<SujetFichier | null>(null);
  const [msgDocs, setMsgDocs] = useState("");
  const docRef = useRef<HTMLInputElement>(null);

  const publierDoc = () => {
    if (!dTitre.trim() || !dDesc.trim()) { setMsgDocs("⚠ Titre et description sont obligatoires."); return; }
    const nouveau: DocOfficiel = { id: "doc" + Date.now(), titre: dTitre.trim(), matiereId: dMatiere, niveaux: dNiveaux, description: dDesc.trim(), editeur: "Administration — EDUK'AFRIKA", fichier: dFichier ?? undefined };
    setDocs((prev) => [nouveau, ...prev]);
    setMsgDocs("✓ Document officiel publié — visible en lecture seule dans « Mes fichiers » côté élèves.");
    setDTitre(""); setDDesc(""); setDFichier(null);
  };

  const lireFichierAdmin = async (liste: FileList | null, cb: (f: SujetFichier) => void) => {
    const f = liste?.[0];
    if (!f) return;
    const contenu = await lireFichierBorne(f, 5);
    if (!contenu) { setMsgSujets("⚠ Fichier trop volumineux pour la démo (5 Mo max) ou lecture impossible."); return; }
    cb({ nom: f.name, type: f.type, contenu });
  };

  const selectCls = "field py-2 text-[13px] font-bold";

  return (
    <Section>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-chalk text-2xl text-or-600">Console école</p>
          <h1 className="font-display text-3xl font-extrabold text-ink sm:text-4xl">Administration</h1>
        </div>
        <button onClick={onSortie} className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-ink/20 px-4 py-2.5 text-[13.5px] font-bold text-ink-2 hover:border-red-300 hover:text-red-700"><Icone nom="sortie" taille={16} /> Quitter la console</button>
      </div>

      <div className="mb-6 flex gap-1.5 rounded-xl bg-ink/5 p-1">
        {([["parents", "Codes parents", "famille"], ["sujets", "Anciens sujets", "doc"], ["docs", "Documents officiels", "livre"]] as const).map(([id, label, ic]) => (
          <button key={id} onClick={() => setOnglet(id)} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-[13.5px] font-bold transition-colors ${onglet === id ? "bg-vert-800 text-craie" : "text-ink-2 hover:text-ink"}`}>
            <Icone nom={ic} taille={16} /> {label}
          </button>
        ))}
      </div>

      {onglet === "parents" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
          <div className="card self-start rounded-2xl p-6">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink"><Icone nom="plus" taille={19} className="text-or-600" /> Créer un code parent</h3>
            <div className="mt-4 space-y-4">
              <Champ label="Téléphone ou e-mail du parent">
                <input className="field" value={idf} onChange={(e) => setIdf(e.target.value)} placeholder="0708091011 ou parent@mail.ci" />
              </Champ>
              <Champ label="Associer à son/ses enfant(s)">
                <div className="space-y-2">
                  {ELEVES_DEMO.map((e) => (
                    <label key={e.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border-[1.5px] p-3 transition-colors ${enfantsSel.includes(e.id) ? "border-vert-700 bg-vert-50" : "border-ink/15 bg-white hover:border-vert-600"}`}>
                      <input type="checkbox" checked={enfantsSel.includes(e.id)} onChange={() => setEnfantsSel((p) => p.includes(e.id) ? p.filter((x) => x !== e.id) : [...p, e.id])} className="h-4 w-4 accent-vert-700" />
                      <span className="text-[13.5px] font-bold text-ink">{e.nom}</span>
                      <span className="ml-auto text-[12px] text-ink-2">{CLASSES.find((c) => c.id === e.classeId)?.label}</span>
                    </label>
                  ))}
                </div>
              </Champ>
              <button onClick={creerCode} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-or-500 px-5 py-3 font-bold text-[#2b1600] transition-all hover:-translate-y-0.5 hover:bg-or-400"><Icone nom="etincelle" taille={17} /> Générer le code unique</button>
              {msgParents && <p className="rounded-lg bg-vert-50 px-3 py-2.5 text-[12.5px] font-semibold text-vert-800">{msgParents}</p>}
              <p className="text-[11.5px] leading-relaxed text-ink-2">Le mot de passe est créé par le parent lui-même à la première connexion — l'école ne le connaît jamais.</p>
            </div>
          </div>

          <div className="card overflow-hidden rounded-2xl">
            <div className="bg-vert-950 px-5 py-3.5"><p className="font-display text-[15px] font-bold text-craie">Codes parents existants ({codes.length})</p></div>
            <div className="divide-y divide-ink/5">
              {codes.map((c) => (
                <div key={c.code} className={`flex flex-wrap items-center gap-3 px-5 py-4 transition-colors ${c.actif ? "" : "opacity-60"}`}>
                  <span className="rounded-lg bg-ink/5 px-2.5 py-1.5 font-display text-[13.5px] font-extrabold tracking-wide text-ink">{c.code}</span>
                  <div className="min-w-[140px] flex-1">
                    <p className="text-[13px] font-bold text-ink">{c.identifiant}</p>
                    <p className="text-[11.5px] text-ink-2">Enfants : {c.enfants.map((id) => ELEVES_DEMO.find((e) => e.id === id)?.nom ?? id).join(", ") || "—"}</p>
                  </div>
                  <Badge ton={c.passHash ? "vert" : "neutre"}>{c.passHash ? "Mot de passe créé" : "En attente d'activation"}</Badge>
                  <Badge ton={c.actif ? "vert" : "rouge"}>{c.actif ? "Actif" : "Désactivé"}</Badge>
                  <button onClick={() => setCodes((prev) => prev.map((x) => x.code === c.code ? { ...x, actif: !x.actif } : x))} className={`rounded-lg border-[1.5px] px-3 py-1.5 text-[12px] font-bold transition-colors ${c.actif ? "border-red-200 text-red-700 hover:bg-red-50" : "border-vert-200 text-vert-700 hover:bg-vert-50"}`}>
                    {c.actif ? "Désactiver" : "Réactiver"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {onglet === "sujets" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
          <div className="card self-start rounded-2xl p-6">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink"><Icone nom="deposer" taille={19} className="text-or-600" /> Téléverser un sujet RÉEL</h3>
            <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[12px] font-semibold text-red-800">Règle d'intégrité : seuls des sujets réellement scannés (PDF/image) peuvent être publiés. Un sujet sans fichier est refusé.</p>
            <div className="mt-4 space-y-3.5">
              <input ref={fichierRef} type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => lireFichierAdmin(e.target.files, setSFichier)} />
              <button onClick={() => fichierRef.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-vert-400 bg-vert-50/60 px-4 py-5 text-[13.5px] font-bold text-vert-800 transition-colors hover:bg-vert-100">
                <Icone nom="trombone" taille={18} /> {sFichier ? `✓ ${sFichier.nom}` : "Choisir le PDF ou le scan (5 Mo max)"}
              </button>
              <div className="grid grid-cols-2 gap-3">
                <Champ label="Année"><select className={selectCls} value={sAnnee} onChange={(e) => setSAnnee(e.target.value)}>{[2025, 2024, 2023, 2022, 2021, 2020, 2019].map((a) => <option key={a}>{a}</option>)}</select></Champ>
                <Champ label="Examen"><select className={selectCls} value={sExamen} onChange={(e) => setSExamen(e.target.value as "BEPC" | "BAC")}><option>BEPC</option><option>BAC</option></select></Champ>
                <Champ label="Série (BAC)"><select className={selectCls} value={sSerie} onChange={(e) => setSSerie(e.target.value as typeof sSerie)} disabled={sExamen === "BEPC"}><option value="">— (BEPC)</option><option value="A">A</option><option value="C">C</option><option value="D">D</option></select></Champ>
                <Champ label="Matière"><select className={selectCls} value={sMatiere} onChange={(e) => setSMatiere(e.target.value)}>{MATIERES.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}</select></Champ>
              </div>
              <Champ label="Session"><input className="field" value={sSession} onChange={(e) => setSSession(e.target.value)} placeholder="Session juin 2025" /></Champ>
              <Champ label="Source"><input className="field" value={sSource} onChange={(e) => setSSource(e.target.value)} placeholder="DECO — sujet officiel" /></Champ>
              <button onClick={publierSujet} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-vert-800 px-5 py-3 font-bold text-craie transition-all hover:-translate-y-0.5 hover:bg-vert-700"><Icone nom="coche" taille={17} /> Publier dans la section élèves</button>
              {msgSujets && <p className="rounded-lg bg-vert-50 px-3 py-2.5 text-[12.5px] font-semibold text-vert-800">{msgSujets}</p>}
            </div>
          </div>

          <div className="card overflow-hidden rounded-2xl">
            <div className="bg-vert-950 px-5 py-3.5"><p className="font-display text-[15px] font-bold text-craie">Catalogue ({sujets.length} fiches · {sujets.filter((s) => s.fichier).length} en ligne)</p></div>
            <div className="nicescroll max-h-[560px] divide-y divide-ink/5 overflow-y-auto">
              {sujets.map((s) => {
                const m = matiereById(s.matiereId);
                return (
                  <div key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                    <span className="font-display text-xl font-extrabold" style={{ color: m?.teinte }}>{s.annee}</span>
                    <div className="min-w-[150px] flex-1">
                      <p className="text-[13.5px] font-bold text-ink">{s.examen}{s.serie ? " " + s.serie : ""} — {m?.nom}</p>
                      <p className="text-[11.5px] text-ink-2">{s.session} · {s.source}</p>
                    </div>
                    {s.fichier ? (
                      <button onClick={() => telecharge(s.fichier!.contenu, s.fichier!.nom)} className="flex items-center gap-1.5 rounded-lg bg-vert-100 px-2.5 py-1.5 text-[11.5px] font-bold text-vert-800 hover:bg-vert-200"><Icone nom="telecharger" taille={13} /> En ligne</button>
                    ) : (
                      <Badge ton="neutre">Numérisation en cours</Badge>
                    )}
                    <button onClick={() => setSujets((prev) => prev.filter((x) => x.id !== s.id))} className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50" aria-label="Retirer"><Icone nom="corbeille" taille={14} /></button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {onglet === "docs" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
          <div className="card self-start rounded-2xl p-6">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink"><Icone nom="livre" taille={19} className="text-or-600" /> Publier un document de cours</h3>
            <p className="mt-2 text-[12.5px] text-ink-2">Ces contenus vérifiés alimentent l'espace « Documents officiels » des élèves, en lecture seule — séparés de leurs uploads personnels.</p>
            <div className="mt-4 space-y-3.5">
              <Champ label="Titre"><input className="field" value={dTitre} onChange={(e) => setDTitre(e.target.value)} placeholder="Ex. : Programme officiel de SVT — Tle D" /></Champ>
              <div className="grid grid-cols-2 gap-3">
                <Champ label="Matière"><select className={selectCls} value={dMatiere} onChange={(e) => setDMatiere(e.target.value)}>{MATIERES.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}</select></Champ>
                <Champ label="Niveaux">
                  <div className="nicescroll flex max-h-[86px] flex-wrap gap-1 overflow-y-auto rounded-xl border border-ink/15 bg-white p-2">
                    {CLASSES.map((c) => (
                      <button key={c.id} type="button" onClick={() => setDNiveaux((p) => p.includes(c.id) ? p.filter((x) => x !== c.id) : [...p, c.id])} className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${dNiveaux.includes(c.id) ? "bg-vert-800 text-craie" : "bg-ink/5 text-ink-2"}`}>{c.label}</button>
                    ))}
                  </div>
                </Champ>
              </div>
              <Champ label="Description"><textarea className="field" rows={3} value={dDesc} onChange={(e) => setDDesc(e.target.value)} placeholder="Ce que contient le document, d'où il vient…" /></Champ>
              <input ref={docRef} type="file" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const contenu = await lireFichierBorne(f, 5); if (contenu) setDFichier({ nom: f.name, type: f.type, contenu }); }} />
              <button onClick={() => docRef.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-or-400 bg-or-50/60 px-4 py-3.5 text-[13px] font-bold text-or-800 hover:bg-or-100">
                <Icone nom="trombone" taille={17} /> {dFichier ? `✓ ${dFichier.nom}` : "Joindre le fichier (optionnel)"}
              </button>
              <button onClick={publierDoc} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-vert-800 px-5 py-3 font-bold text-craie transition-all hover:-translate-y-0.5 hover:bg-vert-700"><Icone nom="coche" taille={17} /> Publier</button>
              {msgDocs && <p className="rounded-lg bg-vert-50 px-3 py-2.5 text-[12.5px] font-semibold text-vert-800">{msgDocs}</p>}
            </div>
          </div>

          <div className="card overflow-hidden rounded-2xl">
            <div className="bg-vert-950 px-5 py-3.5"><p className="font-display text-[15px] font-bold text-craie">Documents publiés ({docs.length})</p></div>
            <div className="nicescroll max-h-[560px] divide-y divide-ink/5 overflow-y-auto">
              {docs.map((d) => {
                const m = matiereById(d.matiereId);
                return (
                  <div key={d.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg text-white" style={{ background: m?.teinte }}><Icone nom={m?.icone ?? "doc"} taille={17} /></span>
                    <div className="min-w-[160px] flex-1">
                      <p className="text-[13.5px] font-bold leading-snug text-ink">{d.titre}</p>
                      <p className="text-[11.5px] text-ink-2">{m?.nom} · {d.niveaux.map((n) => CLASSES.find((c) => c.id === n)?.label).join(", ")} · {d.fichier ? d.fichier.nom : "sans fichier joint"}</p>
                    </div>
                    <button onClick={() => setDocs((prev) => prev.filter((x) => x.id !== d.id))} className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50" aria-label="Retirer"><Icone nom="corbeille" taille={14} /></button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}
