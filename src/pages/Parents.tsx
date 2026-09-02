import { useEffect, useState } from "react";
import { CODES_PARENTS_SEED, ELEVES_DEMO, NOTES_DEMO, ABSENCES_DEMO, EMPLOIS_DEMO, DEVOIRS_DEMO, ANNONCES_DEMO, MESSAGES_DEMO, matiereById, classeLabel, type CodeParent } from "../data";
import { useStock, sha256 } from "../lib";
import { Section, TitreSection, Badge, Icone, Champ } from "../components";

const MAX_ESSAIS = 5;
const BLOCAGE_MS = 5 * 60 * 1000;

export default function Parents() {
  const [codes, setCodes] = useStock<CodeParent[]>("parents", CODES_PARENTS_SEED);
  const [session, setSession] = useStock<string | null>("parentSession", null);
  const me = codes.find((c) => c.code === session) ?? null;

  if (me && me.actif) return <EspaceParent me={me} onSortie={() => setSession(null)} />;
  return <Connexion codes={codes} setCodes={setCodes} onConnexion={(code) => setSession(code)} />;
}

/* ---------------- Connexion : code parent + identifiant + mot de passe ---------------- */

function Connexion({ codes, setCodes, onConnexion }: { codes: CodeParent[]; setCodes: (c: CodeParent[] | ((p: CodeParent[]) => CodeParent[])) => void; onConnexion: (code: string) => void }) {
  const [mode, setMode] = useState<"connexion" | "premiere" | "oubli">("connexion");
  const [code, setCode] = useState("");
  const [identifiant, setIdentifiant] = useState("");
  const [passe, setPasse] = useState("");
  const [passe2, setPasse2] = useState("");
  const [erreur, setErreur] = useState("");
  const [ok, setOk] = useState("");
  const [verrou, setVerrou] = useState(0);

  const majCompte = (compte: CodeParent) => setCodes((prev) => prev.map((c) => (c.code === compte.code ? compte : c)));

  useEffect(() => {
    if (verrou <= Date.now()) return;
    const t = setInterval(() => setVerrou((v) => (v <= Date.now() ? 0 : v)), 1000);
    return () => clearInterval(t);
  }, [verrou]);

  const bloqueRestant = verrou > Date.now() ? Math.ceil((verrou - Date.now()) / 1000) : 0;

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(""); setOk("");
    const c = code.trim().toUpperCase();
    const idf = identifiant.trim().toLowerCase();
    if (!c || !idf) { setErreur("Renseignez le code parent et le téléphone / e-mail."); return; }

    const cpt = codes.find((x) => x.code.toUpperCase() === c && x.identifiant.toLowerCase() === idf);
    if (!cpt) { setErreur("Code parent ou identifiant inconnu. Vérifiez le courrier remis par l'école."); return; }
    if (!cpt.actif) { setErreur("Ce code parent a été désactivé par l'administration. Contactez l'école."); return; }

    if (mode === "connexion") {
      if (cpt.bloqueJusqua > Date.now()) { setVerrou(cpt.bloqueJusqua); setErreur("Trop de tentatives : l'accès est bloqué temporairement par sécurité."); return; }
      if (!passe) { setErreur("Saisissez votre mot de passe personnel."); return; }
      if (!cpt.passHash) { setMode("premiere"); setOk("Code vérifié ✓ Créez maintenant votre mot de passe personnel."); return; }
      const h = await sha256(passe);
      if (h !== cpt.passHash) {
        const essais = cpt.essais + 1;
        const bloque = essais >= MAX_ESSAIS ? Date.now() + BLOCAGE_MS : 0;
        majCompte({ ...cpt, essais, bloqueJusqua: bloque });
        if (bloque) { setVerrou(bloque); setErreur(`Trop de tentatives (${MAX_ESSAIS}). Connexion bloquée 5 minutes par sécurité.`); }
        else setErreur(`Mot de passe incorrect. Essai ${essais}/${MAX_ESSAIS} — après ${MAX_ESSAIS} échecs, l'accès est bloqué 5 minutes.`);
        return;
      }
      majCompte({ ...cpt, essais: 0, bloqueJusqua: 0 });
      onConnexion(cpt.code);
      return;
    }

    /* Première connexion OU réinitialisation : création du mot de passe */
    if (mode === "oubli" && cpt.passHash && !ok.startsWith("Identité")) {
      setOk("Identité vérifiée ✓ Choisissez votre nouveau mot de passe.");
      majCompte({ ...cpt, essais: 0, bloqueJusqua: 0 });
      return;
    }
    if (passe.length < 6) { setErreur("Le mot de passe doit contenir au moins 6 caractères."); return; }
    if (passe !== passe2) { setErreur("Les deux mots de passe ne correspondent pas."); return; }
    const h = await sha256(passe);
    majCompte({ ...cpt, passHash: h, essais: 0, bloqueJusqua: 0 });
    onConnexion(cpt.code);
  };

  const enCreation = mode === "premiere" || (mode === "oubli" && ok.startsWith("Identité"));

  return (
    <Section>
      <div className="mx-auto max-w-5xl">
        <TitreSection surtitre="Accès famille — sans compte Google" titre={<>L'Espace <span className="text-vert-700">Parents</span></>} />
        <div className="grid gap-8 lg:grid-cols-[1fr_1.15fr]">
          <div className="space-y-4">
            <div className="card rounded-2xl p-6">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink"><Icone nom="famille" taille={20} className="text-or-600" /> Comment ça marche ?</h3>
              <ol className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-ink-2">
                {[
                  ["1", "L'école vous remet un code parent unique (ex. PA-2024-001)."],
                  ["2", "Première visite : saisissez ce code + votre téléphone ou e-mail, puis créez votre mot de passe personnel."],
                  ["3", "Ensuite, connectez-vous avec ces trois éléments — et consultez notes, absences, emploi du temps, devoirs et messages."],
                ].map(([n, t]) => (
                  <li key={n} className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-or-500 font-display text-[13px] font-extrabold text-[#2b1600]">{n}</span>{t}</li>
                ))}
              </ol>
            </div>
            <div className="card rounded-2xl border-vert-200 bg-vert-50 p-6">
              <h3 className="flex items-center gap-2 font-display text-[15px] font-bold text-vert-800"><Icone nom="bouclier" taille={18} /> Sécurité et confidentialité</h3>
              <ul className="mt-3 space-y-2 text-[12.5px] leading-relaxed text-vert-800">
                <li>✓ Aucun mot de passe stocké en clair — uniquement son empreinte SHA-256.</li>
                <li>✓ {MAX_ESSAIS} essais maximum, puis blocage temporaire de 5 minutes.</li>
                <li>✓ Chaque parent ne voit QUE son ou ses enfants — jamais ceux des autres familles.</li>
                <li>✓ Lecture seule : impossible de modifier notes, absences ou bulletins.</li>
                <li>✓ L'école peut désactiver un code à tout moment (page Administration).</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-dashed border-or-400 bg-or-50 p-5">
              <p className="font-chalk text-xl text-or-700">Accès de démonstration</p>
              <p className="mt-1 text-[13px] text-or-800">Code <strong className="rounded bg-white px-1.5 py-0.5">PA-2024-001</strong> · Identifiant <strong className="rounded bg-white px-1.5 py-0.5">0701020304</strong> · Première connexion : créez votre mot de passe (données enfants fictives, affichées comme telles).</p>
            </div>
          </div>

          <form onSubmit={soumettre} className="card self-start rounded-2xl p-6 sm:p-8">
            <div className="flex gap-1.5 rounded-xl bg-ink/5 p-1">
              <button type="button" onClick={() => { setMode("connexion"); setErreur(""); setOk(""); }} className={`flex-1 rounded-lg px-3 py-2 text-[13px] font-bold transition-colors ${mode === "connexion" ? "bg-vert-800 text-craie" : "text-ink-2"}`}>Connexion</button>
              <button type="button" onClick={() => { setMode("premiere"); setErreur(""); setOk(""); }} className={`flex-1 rounded-lg px-3 py-2 text-[13px] font-bold transition-colors ${mode === "premiere" ? "bg-vert-800 text-craie" : "text-ink-2"}`}>Première connexion</button>
              <button type="button" onClick={() => { setMode("oubli"); setErreur(""); setOk(""); }} className={`flex-1 rounded-lg px-3 py-2 text-[13px] font-bold transition-colors ${mode === "oubli" ? "bg-vert-800 text-craie" : "text-ink-2"}`}>Mot de passe oublié</button>
            </div>

            <p className="mt-5 text-[13px] text-ink-2">
              {mode === "connexion" && "Ravie de vous revoir ! Vos trois identifiants, s'il vous plaît."}
              {mode === "premiere" && "Munissez-vous du courrier de l'école : après vérification du code, vous créerez votre mot de passe."}
              {mode === "oubli" && "Réinitialisation sécurisée : vérifiez d'abord votre identité (code + identifiant), puis choisissez un nouveau mot de passe."}
            </p>

            <div className="mt-4 space-y-4">
              <Champ label="Code parent unique" aide="Fourni par l'école (ex. PA-2024-001).">
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-vert-700"><Icone nom="doc" taille={17} /></span>
                  <input className="field pl-10 font-bold uppercase" value={code} onChange={(e) => setCode(e.target.value)} placeholder="PA-2024-001" autoComplete="off" />
                </div>
              </Champ>
              <Champ label="Numéro de téléphone ou adresse e-mail">
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-vert-700"><Icone nom="telephone" taille={17} /></span>
                  <input className="field pl-10" value={identifiant} onChange={(e) => setIdentifiant(e.target.value)} placeholder="0701020304 ou nom@mail.ci" autoComplete="off" />
                </div>
              </Champ>

              {(mode === "connexion" || enCreation) && (
                <Champ label={enCreation ? "Nouveau mot de passe (6 caractères min.)" : "Mot de passe personnel"} aide={enCreation ? "Stocké uniquement sous forme d'empreinte chiffrée SHA-256." : undefined}>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-vert-700"><Icone nom="cadenas" taille={17} /></span>
                    <input type="password" className="field pl-10" value={passe} onChange={(e) => setPasse(e.target.value)} placeholder="••••••••" />
                  </div>
                </Champ>
              )}
              {enCreation && (
                <Champ label="Confirmez le mot de passe">
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-vert-700"><Icone nom="cadenas" taille={17} /></span>
                    <input type="password" className="field pl-10" value={passe2} onChange={(e) => setPasse2(e.target.value)} placeholder="••••••••" />
                  </div>
                </Champ>
              )}

              {erreur && <p className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-[13px] font-semibold text-red-800"><Icone nom="alerte" taille={16} className="mt-0.5 shrink-0" /> {bloqueRestant > 0 ? `Accès bloqué — réessayez dans ${Math.floor(bloqueRestant / 60)} min ${String(bloqueRestant % 60).padStart(2, "0")} s. ${erreur}` : erreur}</p>}
              {ok && <p className="flex items-center gap-2 rounded-lg bg-vert-50 px-3 py-2.5 text-[13px] font-semibold text-vert-800"><Icone nom="coche" taille={16} /> {ok}</p>}

              <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-or-500 px-5 py-3.5 text-[15px] font-bold text-[#2b1600] transition-all hover:-translate-y-0.5 hover:bg-or-400">
                <Icone nom={mode === "connexion" ? "cadenas" : "etincelle"} taille={18} />
                {mode === "connexion" ? "Se connecter" : enCreation ? "Enregistrer le nouveau mot de passe" : "Vérifier mon identité"}
              </button>
              <p className="text-center text-[11.5px] text-ink-2">Pas de « Continuer avec Google » ici : l'accès famille repose sur le code remis par l'école.</p>
            </div>
          </form>
        </div>
      </div>
    </Section>
  );
}

/* ---------------- Espace parent : lecture seule, uniquement ses enfants ---------------- */

const ONGLETS = [
  { id: "notes", label: "Notes & bulletins", ic: "cible" },
  { id: "absences", label: "Absences & retards", ic: "horloge" },
  { id: "emploi", label: "Emploi du temps", ic: "calendrier" },
  { id: "devoirs", label: "Devoirs & sujets", ic: "livre" },
  { id: "annonces", label: "Annonces", ic: "info" },
  { id: "messages", label: "Messages enseignants", ic: "courrier" },
] as const;

function EspaceParent({ me, onSortie }: { me: CodeParent; onSortie: () => void }) {
  const [enfantId, setEnfantId] = useState(me.enfants[0]);
  const [onglet, setOnglet] = useState<string>("notes");
  const enfants = ELEVES_DEMO.filter((e) => me.enfants.includes(e.id));
  const enfant = enfants.find((e) => e.id === enfantId) ?? enfants[0];

  if (!enfant) return null;
  const notes = NOTES_DEMO[enfant.id] ?? [];
  const moyennes = notes.map((n) => ({ ...n, moy: (n.t1 + n.t2 + n.t3) / 3 }));
  const moyenneGenerale = moyennes.length ? moyennes.reduce((s, n) => s + n.moy, 0) / moyennes.length : 0;

  return (
    <Section>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-chalk text-2xl text-or-600">Bonjour, famille {me.code} 👋</p>
          <h1 className="font-display text-3xl font-extrabold text-ink sm:text-4xl">Espace Parents</h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge ton="vert"><Icone nom="bouclier" taille={13} /> Session sécurisée · lecture seule</Badge>
          <button onClick={onSortie} className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-ink/20 px-4 py-2.5 text-[13.5px] font-bold text-ink-2 transition-colors hover:border-red-300 hover:text-red-700"><Icone nom="sortie" taille={16} /> Se déconnecter</button>
        </div>
      </div>

      {enfants.length > 1 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {enfants.map((e) => (
            <button key={e.id} onClick={() => setEnfantId(e.id)} className={`flex items-center gap-3 rounded-2xl border-[1.5px] px-4 py-3 transition-all ${enfant.id === e.id ? "border-vert-700 bg-vert-800 text-craie shadow-lg" : "border-ink/15 bg-white text-ink hover:border-vert-600"}`}>
              <span className={`flex h-9 w-9 items-center justify-center rounded-full font-display text-[13px] font-extrabold ${enfant.id === e.id ? "bg-or-500 text-[#2b1600]" : "bg-vert-100 text-vert-800"}`}>{e.nom.split(" ").map((p) => p[0]).join("")}</span>
              <span className="text-left"><span className="block text-[14px] font-bold">{e.nom}</span><span className={`block text-[11.5px] ${enfant.id === e.id ? "text-vert-200" : "text-ink-2"}`}>{classeLabel(e.classeId)} · {e.etablissement}</span></span>
            </button>
          ))}
        </div>
      )}

      <div className="card mb-6 flex flex-wrap items-center gap-4 rounded-2xl p-5">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-vert-800 font-display text-xl font-extrabold text-or-400">{enfant.nom.split(" ").map((p) => p[0]).join("")}</span>
        <div className="flex-1">
          <h2 className="font-display text-xl font-extrabold text-ink">{enfant.nom}</h2>
          <p className="text-[13px] text-ink-2">{classeLabel(enfant.classeId)} · {enfant.etablissement} · Année 2025 – 2026</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-2">Moyenne générale (données de démo)</p>
          <p className="font-display text-3xl font-extrabold text-vert-700">{moyenneGenerale.toFixed(2)}<span className="text-base text-ink-2"> / 20</span></p>
        </div>
      </div>

      <div className="nicescroll mb-6 flex gap-1.5 overflow-x-auto rounded-xl bg-ink/5 p-1">
        {ONGLETS.map((o) => (
          <button key={o.id} onClick={() => setOnglet(o.id)} className={`flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-bold transition-colors ${onglet === o.id ? "bg-vert-800 text-craie" : "text-ink-2 hover:text-ink"}`}>
            <Icone nom={o.ic} taille={15} /> {o.label}
          </button>
        ))}
      </div>

      <div className="popin" key={onglet + enfant.id}>
        {onglet === "notes" && (
          <div className="card overflow-hidden rounded-2xl">
            <div className="flex items-center justify-between bg-vert-950 px-5 py-3.5">
              <p className="font-display text-[15px] font-bold text-craie">Bulletin — moyennes par trimestre</p>
              <Badge ton="or"><Icone nom="cadenas" taille={12} /> Lecture seule</Badge>
            </div>
            <div className="nicescroll overflow-x-auto">
              <table className="w-full min-w-[560px] text-[13.5px]">
                <thead>
                  <tr className="border-b border-ink/10 bg-vert-50 text-left text-[11.5px] uppercase tracking-wider text-ink-2">
                    <th className="px-5 py-3">Matière</th><th className="px-3 py-3">Trim. 1</th><th className="px-3 py-3">Trim. 2</th><th className="px-3 py-3">Trim. 3</th><th className="px-5 py-3">Moyenne</th>
                  </tr>
                </thead>
                <tbody>
                  {moyennes.map((n) => {
                    const m = matiereById(n.matiereId);
                    return (
                      <tr key={n.matiereId} className="border-b border-ink/5 transition-colors hover:bg-or-50/50">
                        <td className="flex items-center gap-2.5 px-5 py-3 font-bold text-ink"><span className="h-2.5 w-2.5 rounded-full" style={{ background: m?.teinte }} /> {m?.nom}</td>
                        <td className="px-3 py-3">{n.t1.toFixed(1)}</td>
                        <td className="px-3 py-3">{n.t2.toFixed(1)}</td>
                        <td className="px-3 py-3">{n.t3 ? n.t3.toFixed(1) : "—"}</td>
                        <td className="px-5 py-3">
                          <span className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-1 font-display font-extrabold ${n.moy >= 12 ? "bg-vert-100 text-vert-800" : n.moy >= 10 ? "bg-or-100 text-or-800" : "bg-red-50 text-red-700"}`}>
                            {n.moy.toFixed(1)} / 20
                            <span className="h-1.5 w-16 overflow-hidden rounded-full bg-white/60"><span className="bargrow block h-full rounded-full" style={{ width: `${(n.moy / 20) * 100}%`, background: m?.teinte }} /></span>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="border-t border-ink/10 bg-vert-50 px-5 py-3 text-[12px] text-ink-2">Données de démonstration fictives · Seule l'administration de l'école peut saisir ou modifier les notes.</p>
          </div>
        )}

        {onglet === "absences" && (() => {
          const a = ABSENCES_DEMO[enfant.id];
          return (
            <div className="grid gap-4 md:grid-cols-3">
              {[
                { k: "Heures d'absence", v: `${a.absencesHeures} h`, ic: "horloge", ton: a.absencesHeures === 0 ? "vert" : "or" },
                { k: "Retards", v: String(a.retards), ic: "calendrier", ton: a.retards === 0 ? "vert" : "or" },
                { k: "Statut", v: a.absencesHeures + a.retards === 0 ? "Assiduité exemplaire" : "À surveiller", ic: "bouclier", ton: a.absencesHeures + a.retards === 0 ? "vert" : "or" },
              ].map((c) => (
                <div key={c.k} className="card rounded-2xl p-5 text-center">
                  <span className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl ${c.ton === "vert" ? "bg-vert-100 text-vert-700" : "bg-or-100 text-or-600"}`}><Icone nom={c.ic} taille={22} /></span>
                  <p className="mt-3 font-display text-3xl font-extrabold text-ink">{c.v}</p>
                  <p className="text-[12.5px] font-bold uppercase tracking-wide text-ink-2">{c.k}</p>
                </div>
              ))}
              <p className="rounded-2xl border border-ink/10 bg-white/70 p-5 text-[13.5px] leading-relaxed text-ink-2 md:col-span-3"><strong className="text-ink">Observations de la vie scolaire : </strong>{a.observations}</p>
            </div>
          );
        })()}

        {onglet === "emploi" && (
          <div className="card overflow-hidden rounded-2xl">
            <div className="bg-vert-950 px-5 py-3.5"><p className="font-display text-[15px] font-bold text-craie">Emploi du temps de {enfant.nom.split(" ")[0]} — {classeLabel(enfant.classeId)}</p></div>
            <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
              {["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"].map((j) => (
                <div key={j} className="rounded-xl border border-ink/10 bg-white p-3.5">
                  <p className="font-display text-[14px] font-extrabold text-vert-800">{j}</p>
                  <ul className="mt-2 space-y-2">
                    {(EMPLOIS_DEMO[enfant.id] ?? []).filter((c) => c.jour === j).map((c, i) => {
                      const m = matiereById(c.matiereId);
                      return (
                        <li key={i} className="flex items-center gap-2 rounded-lg p-1.5 text-[12.5px]" style={{ background: (m?.teinte ?? "#888") + "14" }}>
                          <span className="h-7 w-1 rounded-full" style={{ background: m?.teinte }} />
                          <span><strong className="block text-ink">{m?.nom}</strong><span className="text-ink-2">{c.heures} · {c.salle}</span></span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {onglet === "devoirs" && (
          <div className="grid gap-3 md:grid-cols-2">
            {(DEVOIRS_DEMO[enfant.id] ?? []).map((d, i) => {
              const m = matiereById(d.matiereId);
              return (
                <div key={i} className="card card-tab rounded-2xl p-5" style={{ "--tab": m?.teinte } as React.CSSProperties}>
                  <div className="flex items-center justify-between">
                    <span className="rounded-lg px-2.5 py-1 text-[11.5px] font-extrabold uppercase tracking-wide text-white" style={{ background: m?.teinte }}>{m?.nom}</span>
                    <Badge ton="or"><Icone nom="calendrier" taille={12} /> Pour {d.pourLe}</Badge>
                  </div>
                  <p className="mt-3 text-[14px] font-semibold leading-relaxed text-ink">{d.intitule}</p>
                  <p className="mt-3 text-[12px] text-ink-2">Astuce : votre enfant peut s'entraîner avec le Prof IA de {m?.nom} sur EDUK'AFRIKA (section Profs IA).</p>
                </div>
              );
            })}
          </div>
        )}

        {onglet === "annonces" && (
          <div className="space-y-3">
            {ANNONCES_DEMO.map((a) => (
              <div key={a.titre} className="card rounded-2xl p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-or-500/15 text-or-600"><Icone nom="info" taille={19} /></span>
                  <div className="flex-1"><h3 className="font-display text-[16px] font-bold text-ink">{a.titre}</h3><p className="text-[12px] text-ink-2">Publiée le {new Date(a.date).toLocaleDateString("fr-FR")} par la direction</p></div>
                </div>
                <p className="mt-3 rounded-xl bg-vert-50 p-3.5 text-[13.5px] leading-relaxed text-vert-800">{a.texte}</p>
              </div>
            ))}
          </div>
        )}

        {onglet === "messages" && (
          <div className="space-y-3">
            {(MESSAGES_DEMO[enfant.id] ?? []).map((m) => (
              <div key={m.date + m.de} className="card rounded-2xl p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-vert-800 text-craie"><Icone nom="eleve" taille={18} /></span>
                  <div><p className="text-[14px] font-bold text-ink">{m.de}</p><p className="text-[12px] text-ink-2">{new Date(m.date).toLocaleDateString("fr-FR")} · à propos de {enfant.nom.split(" ")[0]}</p></div>
                  <span className="ml-auto rounded-full bg-vert-100 px-2.5 py-1 text-[11px] font-bold text-vert-800">Répondre via l'école</span>
                </div>
                <p className="mt-3 border-l-[3px] border-or-400 bg-or-50/60 p-3.5 text-[13.5px] italic leading-relaxed text-ink">« {m.texte} »</p>
              </div>
            ))}
            <p className="text-[12.5px] text-ink-2">Les réponses passent par l'école : cet espace reste en lecture seule pour garantir l'intégrité des informations.</p>
          </div>
        )}
      </div>
    </Section>
  );
}
