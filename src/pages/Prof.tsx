import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { MATIERES, CLASSES, classeLabel, matiereById, savoirsDe, type Savoir } from "../data";
import { charge, sauve, useStock, vignette, typeFichier, tailleLisible } from "../lib";
import { cadreSysteme, repondre, reponseSurFichier, analyseComplete, type MessageChat } from "../ai";
import { analyserFichier, validerFichier, type AnalyseResultat } from "../analyse";
import { Section, TitreSection, Badge, Icone, Modale } from "../components";

interface PieceJointe {
  file: File;
  nom: string;
  type: string;
  taille: number;
  apercu?: string; // vignette légère : aperçu garanti quelle que soit la taille d'origine
}

interface Transfert {
  vers: string;
  depuis: string;
  nom: string;
  type: AnalyseResultat["type"];
  description: string;
  texte: string;
  confiance: number;
}

const horodatage = () => new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
const CLE_TRANSFERT = "eduk.transfert.doc";

/* Avant sauvegarde : on retire aperçus de pages et boutons (éphémères, jamais mélangés) */
const nettoyer = (ms: MessageChat[]): MessageChat[] =>
  ms.map(({ role, texte, pieces, date }) => ({ role, texte, pieces, date }));

export default function Prof() {
  const { matiereId } = useParams();
  const navigate = useNavigate();
  const matiere = MATIERES.find((m) => m.id === matiereId);
  const [profil, setProfil] = useStock<{ classeId: string | null }>("profil", { classeId: null });
  const classeId = profil.classeId;

  /* Clé d'isolation : élève (cet appareil) + classe + matière — jamais mélangée */
  const cleChat = `chat.${classeId ?? "sans-classe"}.${matiere?.id ?? "inconnue"}`;
  const [messages, setMessages] = useState<MessageChat[]>([]);
  const [saisie, setSaisie] = useState("");
  const [reflexion, setReflexion] = useState<string | null>(null);
  const [pj, setPj] = useState<PieceJointe[]>([]);
  const [erreurPj, setErreurPj] = useState("");
  const [voirCadre, setVoirCadre] = useState(false);
  const [propositionFaite, setPropositionFaite] = useState(false);
  const finRef = useRef<HTMLDivElement>(null);
  const fichierRef = useRef<HTMLInputElement>(null);
  const derniereAnalyseRef = useRef<AnalyseResultat | null>(null);

  useEffect(() => { setMessages(charge(cleChat, [])); setPropositionFaite(false); }, [cleChat]);
  useEffect(() => { finRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, reflexion]);

  /* Transfert ENTRANT : un document proposé ailleurs, accepté par l'élève.
     Le texte lu devient un NOUVEAU message dans CE chat — l'historique source n'est pas touché. */
  useEffect(() => {
    if (!matiere) return;
    const brut = localStorage.getItem(CLE_TRANSFERT);
    if (!brut) return;
    try {
      const t = JSON.parse(brut) as Transfert;
      if (t.vers !== matiere.id) return; // pas destiné à ce Prof : on n'y touche pas
      localStorage.removeItem(CLE_TRANSFERT);
      const pseudo: AnalyseResultat = { type: t.type, nomFichier: t.nom, description: t.description, texte: t.texte, confiance: t.confiance, lecturePartielle: false, erreur: null };
      const depuisNom = matiereById(t.depuis)?.nom ?? "une autre matière";
      const nouveaux: MessageChat[] = [
        { role: "eleve", texte: `📎 Je t'apporte le document « ${t.nom} » vu avec le Prof de ${depuisNom} : il semble relever de ta matière. Peux-tu l'analyser ?`, date: horodatage() },
        { role: "prof", texte: analyseComplete(matiere.id, classeId, pseudo), date: horodatage() },
      ];
      setMessages((prev) => { const suivant = [...prev, ...nouveaux]; sauve(cleChat, nettoyer(suivant)); return suivant; });
    } catch {
      localStorage.removeItem(CLE_TRANSFERT);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matiere?.id]);

  if (!matiere) {
    return <Section><p className="text-ink-2">Ce prof n'existe pas. <Link to="/profs" className="font-bold text-vert-700 underline">Retour aux professeurs</Link></p></Section>;
  }

  /* ---------- Pièces jointes : validation stricte + vignette garantie ---------- */
  const ajouter = async (liste: FileList | null) => {
    if (!liste) return;
    setErreurPj("");
    const acceptees: PieceJointe[] = [];
    const refus: string[] = [];
    for (const f of Array.from(liste)) {
      const erreur = validerFichier(f);
      if (erreur) { refus.push(erreur); continue; }
      /* La vignette réussit même pour une photo de 8 Mo : l'aperçu fonctionne toujours,
         et c'est le fichier ORIGINAL qui sera analysé (netteté maximale). */
      const apercu = typeFichier(f.name, f.type) === "image" ? await vignette(f) : undefined;
      acceptees.push({ file: f, nom: f.name, type: f.type, taille: f.size, apercu });
    }
    if (refus.length) setErreurPj(refus.join(" "));
    setPj((prev) => [...prev, ...acceptees].slice(0, 4));
  };

  /* ---------- Envoi : question ou fichier réellement analysé ---------- */
  const envoyer = async (texteForce?: string) => {
    const texte = (texteForce ?? saisie).trim();
    if ((!texte && pj.length === 0) || reflexion) return;
    const msgEleve: MessageChat = {
      role: "eleve", texte: texte || `📎 Envoi de ${pj.length} fichier${pj.length > 1 ? "s" : ""}`,
      pieces: pj.map((p) => ({ nom: p.nom, type: p.type, taille: p.taille, apercu: p.apercu })),
      date: horodatage(),
    };
    const piecesAnalysees = [...pj];
    setMessages((prev) => { const suivant = [...prev, msgEleve]; sauve(cleChat, nettoyer(suivant)); return suivant; });
    setSaisie(""); setPj([]); setPropositionFaite(false);

    const reponses: MessageChat[] = [];
    if (piecesAnalysees.length > 0) {
      for (const p of piecesAnalysees) {
        setReflexion(`Le Prof de ${matiere.nom} examine « ${p.nom} »…`);
        try {
          const analyse = await analyserFichier(p.file, (et) => setReflexion(`Le Prof de ${matiere.nom} : ${et}`));
          derniereAnalyseRef.current = analyse;
          const r = reponseSurFichier(matiere.id, classeId, analyse);
          reponses.push({ role: "prof", texte: r.texte, apercus: analyse.apercus, proposition: r.proposition, date: horodatage() });
        } catch {
          reponses.push({ role: "prof", texte: `✅ J'ai bien reçu « ${p.nom} », mais ce document ne peut pas être lu pour le moment. Vérifie le fichier ou envoie une photo nette de la page concernée.`, date: horodatage() });
        }
      }
    } else {
      setReflexion(`Le Prof de ${matiere.nom} réfléchit…`);
      await new Promise((r) => setTimeout(r, 550));
      reponses.push({ role: "prof", texte: repondre(texte, matiere.id, classeId), date: horodatage() });
    }

    setReflexion(null);
    setMessages((prev) => { const suivant = [...prev, ...reponses]; sauve(cleChat, nettoyer(suivant)); return suivant; });
  };

  /* ---------- Boutons de la proposition « autre matière » ---------- */
  const analyserIci = () => {
    const a = derniereAnalyseRef.current;
    if (!a) return;
    setPropositionFaite(true);
    const nouveaux: MessageChat[] = [
      { role: "eleve", texte: "Oui, analyse-le ici, s'il te plaît.", date: horodatage() },
      { role: "prof", texte: analyseComplete(matiere.id, classeId, a), date: horodatage() },
    ];
    setMessages((prev) => { const suivant = [...prev, ...nouveaux]; sauve(cleChat, nettoyer(suivant)); return suivant; });
  };

  const envoyerAilleurs = (versId: string) => {
    const a = derniereAnalyseRef.current;
    if (!a) return;
    setPropositionFaite(true);
    const transfert: Transfert = { vers: versId, depuis: matiere.id, nom: a.nomFichier, type: a.type, description: a.description, texte: a.texte, confiance: a.confiance };
    localStorage.setItem(CLE_TRANSFERT, JSON.stringify(transfert));
    navigate(`/profs/${versId}`);
  };

  const effacerFil = () => {
    if (window.confirm(`Effacer définitivement ta conversation avec le Prof de ${matiere.nom} ? (les autres matières ne sont pas touchées)`)) {
      sauve(cleChat, []);
      setMessages([]);
    }
  };

  const suggestions: Savoir[] = savoirsDe(matiere.id, classeId ?? undefined).slice(0, 4);

  return (
    <div className="mx-auto flex min-h-[78vh] w-full max-w-4xl flex-col px-4 pb-8 pt-6 sm:px-6">
      {/* En-tête du chat */}
      <div className="rounded-t-2xl border border-b-0 border-ink/12 px-4 py-4 sm:px-6" style={{ background: `linear-gradient(120deg, ${matiere.teinte}14, #fbfcf9 60%)` }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link to="/profs" className="rounded-lg border border-ink/15 bg-white p-2 text-ink-2 transition-colors hover:text-ink" aria-label="Retour aux profs"><Icone nom="fleche" taille={16} className="rotate-180" /></Link>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl text-white" style={{ background: matiere.teinte }}><Icone nom={matiere.icone} taille={22} /></span>
            <div>
              <h1 className="font-display text-lg font-extrabold leading-tight text-ink">Prof de {matiere.nom}</h1>
              <p className="flex flex-wrap items-center gap-2 text-[12px] font-bold text-ink-2">
                <Badge ton="vert"><Icone nom="bouclier" taille={11} /> Chat privé {classeLabel(classeId)}</Badge>
                <button onClick={() => setVoirCadre(true)} className="underline decoration-dotted underline-offset-2 hover:text-ink">Voir son system prompt</button>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select value={classeId ?? ""} onChange={(e) => setProfil({ classeId: e.target.value || null })} className="rounded-lg border-[1.5px] border-ink/15 bg-white px-2.5 py-1.5 text-[12.5px] font-bold" aria-label="Mon niveau">
              <option value="">Niveau ?</option>
              {CLASSES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <button onClick={effacerFil} className="rounded-lg border border-ink/15 p-2 text-ink-2 hover:border-red-300 hover:text-red-700" aria-label="Effacer la conversation"><Icone nom="corbeille" taille={16} /></button>
          </div>
        </div>
      </div>

      {/* Fil de conversation */}
      <div className="nicescroll flex-1 space-y-4 overflow-y-auto border-x border-ink/12 bg-white/70 p-4 sm:p-6" style={{ maxHeight: "56vh", minHeight: "380px" }}>
        {messages.length === 0 && !reflexion && (
          <div className="popin mx-auto max-w-lg rounded-2xl border-2 border-dashed border-ink/15 p-6 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white" style={{ background: matiere.teinte }}><Icone nom={matiere.icone} taille={26} /></span>
            <p className="mt-3 font-display text-lg font-extrabold text-ink">Bonjour ! Je suis ton Prof de {matiere.nom}.</p>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">Pose-moi une question du programme de {classeLabel(classeId)}, ou <strong>envoie-moi une photo d'exercice, un PDF ou un DOCX</strong> : je lis réellement le contenu (OCR, extraction de texte) et je t'aide étape par étape — sans jamais rien inventer.</p>
            {suggestions.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                {suggestions.map((s) => (
                  <button key={s.id} onClick={() => envoyer(`Peux-tu m'expliquer : ${s.titre} ?`)} className="rounded-lg border-[1.5px] border-ink/12 bg-white px-2.5 py-1.5 text-[12px] font-bold text-ink-2 transition-colors hover:border-vert-600 hover:text-vert-800">{s.titre}</button>
                ))}
              </div>
            )}
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`popin flex ${m.role === "eleve" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-[13.5px] leading-relaxed sm:max-w-[78%] ${m.role === "eleve" ? "rounded-br-md bg-vert-800 text-craie" : "rounded-bl-md border border-ink/10 bg-white text-ink shadow-sm"}`}>
              {m.pieces && m.pieces.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-2">
                  {m.pieces.map((p, j) => (
                    p.apercu ? (
                      <img key={j} src={p.apercu} alt={p.nom} className="h-28 max-w-[220px] rounded-lg border border-ink/15 object-cover" />
                    ) : (
                      <span key={j} className="flex items-center gap-1.5 rounded-lg bg-ink/10 px-2 py-1 text-[11.5px] font-bold"><Icone nom={typeFichier(p.nom, p.type) === "video" ? "oeil" : "doc"} taille={13} /> {p.nom}</span>
                    )
                  ))}
                </div>
              )}
              {/* Aperçus de pages réellement rendues (PDF) */}
              {m.apercus && m.apercus.length > 0 && (
                <div className="mb-2.5 flex flex-wrap gap-2.5">
                  {m.apercus.map((ap, j) => (
                    <figure key={j} className="max-w-[210px]">
                      <img src={ap.image} alt={ap.etiquette} className="rounded-lg border border-ink/15 shadow-sm" />
                      <figcaption className="mt-1 text-[10.5px] font-bold text-ink-2">{ap.etiquette}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
              <div className="whitespace-pre-line">{m.texte.replace(/\*\*(.+?)\*\*/g, "⟪$1⟫").split(/⟪|⟫/).map((seg, k) => (k % 2 === 1 ? <strong key={k} className={m.role === "eleve" ? "text-or-300" : "text-ink"}>{seg}</strong> : seg))}</div>

              {/* Proposition « autre matière » : jamais de déplacement automatique */}
              {m.proposition && m.role === "prof" && !propositionFaite && i === messages.length - 1 && (
                <div className="popin mt-3 flex flex-wrap gap-2 border-t border-dashed border-or-300 pt-3">
                  <button onClick={analyserIci} className="inline-flex items-center gap-1.5 rounded-lg bg-vert-800 px-3.5 py-2 text-[12.5px] font-bold text-craie transition-all hover:-translate-y-0.5 hover:bg-vert-700">
                    <Icone nom="loupe" taille={14} /> L'analyser ici, en {matiere.nom}
                  </button>
                  <button onClick={() => envoyerAilleurs(m.proposition!.matiereId)} className="inline-flex items-center gap-1.5 rounded-lg bg-or-500 px-3.5 py-2 text-[12.5px] font-bold text-[#2b1600] transition-all hover:-translate-y-0.5 hover:bg-or-400">
                    <Icone nom="envoi" taille={14} /> Envoyer au Prof de {matiereById(m.proposition.matiereId)?.nom}
                  </button>
                </div>
              )}
              {m.proposition && propositionFaite && i === messages.length - 1 && (
                <p className="mt-2 border-t border-dashed border-ink/15 pt-2 text-[11.5px] font-bold text-ink-2">✓ Choix enregistré — les historiques des matières restent séparés.</p>
              )}

              <p className={`mt-1.5 text-[10.5px] font-bold ${m.role === "eleve" ? "text-craie/60" : "text-ink-2/60"}`}>{m.role === "eleve" ? "Toi" : `Prof de ${matiere.nom}`} · {m.date}</p>
            </div>
          </div>
        ))}

        {reflexion && (
          <div className="popin flex justify-start">
            <div className="flex items-center gap-3 rounded-2xl rounded-bl-md border border-ink/10 bg-white px-4 py-3 shadow-sm">
              <span className="flex items-center gap-1">
                <span className="tdot h-2 w-2 rounded-full" style={{ background: matiere.teinte }} />
                <span className="tdot h-2 w-2 rounded-full" style={{ background: matiere.teinte }} />
                <span className="tdot h-2 w-2 rounded-full" style={{ background: matiere.teinte }} />
              </span>
              <span className="text-[12.5px] font-bold text-ink-2">{reflexion}</span>
            </div>
          </div>
        )}
        <div ref={finRef} />
      </div>

      {/* Zone de saisie + pièces jointes */}
      <div className="rounded-b-2xl border border-t-0 border-ink/12 bg-white p-3 sm:p-4">
        {erreurPj && <p className="mb-2 flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2 text-[12.5px] font-semibold text-red-800"><Icone nom="alerte" taille={15} className="mt-0.5 shrink-0" /> {erreurPj}</p>}
        {pj.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {pj.map((p, i) => (
              <span key={i} className="flex items-center gap-2 rounded-lg bg-ink/8 px-2.5 py-1.5 text-[12px] font-bold text-ink">
                {p.apercu ? <img src={p.apercu} alt="" className="h-8 w-8 rounded object-cover" /> : <Icone nom={typeFichier(p.nom, p.type) === "video" ? "oeil" : "doc"} taille={15} />}
                {p.nom} · {tailleLisible(p.taille)}
                <button onClick={() => setPj((prev) => prev.filter((_, j) => j !== i))} className="text-ink-2 hover:text-red-600" aria-label="Retirer"><Icone nom="croix" taille={13} /></button>
              </span>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2">
          <input ref={fichierRef} type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,.mp4" className="hidden" onChange={(e) => { ajouter(e.target.files); e.target.value = ""; }} />
          <button onClick={() => fichierRef.current?.click()} className="pulse-soft flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-or-500 text-[#2b1600] transition-all hover:-translate-y-0.5 hover:bg-or-400" aria-label="Joindre une photo, un PDF, un DOCX ou une vidéo MP4" title="JPG · JPEG · PNG · WEBP · PDF · DOCX · MP4 — 10 Mo max">
            <Icone nom="trombone" taille={19} />
          </button>
          <textarea
            value={saisie}
            onChange={(e) => setSaisie(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); envoyer(); } }}
            rows={1}
            placeholder={`Ta question de ${matiere.nom.toLowerCase()}… ou joins une photo d'exercice (Entrée pour envoyer)`}
            className="field nicescroll min-h-[44px] flex-1 resize-none py-2.5 text-[14px]"
          />
          <button onClick={() => envoyer()} disabled={reflexion !== null || (!saisie.trim() && pj.length === 0)} className="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-vert-800 px-4 font-bold text-craie transition-all hover:-translate-y-0.5 hover:bg-vert-700 disabled:pointer-events-none disabled:opacity-40">
            <Icone nom="envoi" taille={17} /> <span className="hidden sm:inline">Envoyer</span>
          </button>
        </div>
        <p className="mt-2 text-[11px] text-ink-2">Formats acceptés : JPG, JPEG, PNG, WEBP · PDF · DOCX · MP4 — 10 Mo max. Tes fichiers restent privés, liés à toi, à {matiere.nom} et à la date d'envoi.</p>
      </div>

      <Modale ouverte={voirCadre} onFerme={() => setVoirCadre(false)} titre={`System prompt du Prof de ${matiere.nom}`}>
        <pre className="nicescroll whitespace-pre-wrap rounded-xl bg-ink/5 p-4 font-body text-[12.5px] leading-relaxed text-ink-2">{cadreSysteme(matiere.id, classeId)}</pre>
        <p className="mt-3 text-[12.5px] text-ink-2">Ce fil de conversation est stocké sous l'identifiant <code className="rounded bg-ink/8 px-1.5 py-0.5 font-bold">{cleChat}</code> : il est strictement séparé des autres matières, et il n'existe aucune redirection vers une « IA principale ».</p>
      </Modale>
    </div>
  );
}

/* ---------------- Liste des profs ---------------- */

export function ListeProfs() {
  const [profil] = useStock<{ classeId: string | null }>("profil", { classeId: null });
  const groupe = profil.classeId && profil.classeId.length > 2 ? "lycee" : "college";
  return (
    <Section>
      <TitreSection surtitre="Un chat privé par matière" titre={<>Choisis ton <span className="text-vert-700">Prof IA</span></>} texte="Chaque professeur est une conversation indépendante : son historique, son ton pédagogique et ses connaissances sont calés sur ta classe. Envoie-lui tes photos d'exercices, PDF ou DOCX — il les lit réellement (OCR, extraction de texte) et t'aide sur ce qu'il a lu, rien d'autre." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MATIERES.filter((m) => m.groupes.includes(groupe)).map((m, i) => {
          const nb = charge<MessageChat[]>(`chat.${profil.classeId ?? "sans-classe"}.${m.id}`, []).length;
          return (
            <Link key={m.id} to={`/profs/${m.id}`} className="card card-tab block rounded-2xl p-5" style={{ "--tab": m.teinte, transitionDelay: `${(i % 3) * 60}ms` } as React.CSSProperties}>
              <div className="flex items-start justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl text-white" style={{ background: m.teinte }}><Icone nom={m.icone} taille={24} /></span>
                {nb > 0 ? <Badge ton="vert">{nb} messages</Badge> : <Badge ton="neutre">Nouveau fil</Badge>}
              </div>
              <h3 className="mt-4 font-display text-lg font-extrabold text-ink">{m.nom}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-2">{m.description}</p>
              <p className="mt-3 text-[12.5px] font-bold text-ink-2">Ton : {m.tonProf.split(":")[0]}</p>
            </Link>
          );
        })}
      </div>
    </Section>
  );
}
