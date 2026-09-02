import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { CLASSES, classeLabel } from "./data";
import { useStock, useRevele, useEnLigne } from "./lib";

/* ---------------- Icônes SVG dessinées sur mesure ---------------- */

const TRACES: Record<string, ReactNode> = {
  globe: (<><circle cx="12" cy="12" r="9" /><path d="M3.5 12h17M12 3c2.7 2.5 4 5.6 4 9s-1.3 6.5-4 9c-2.7-2.5-4-5.6-4-9s1.3-6.5 4-9Z" /></>),
  craie: (<><path d="m5 15 8.5-8.5a2.1 2.1 0 0 1 3 3L8 18l-4.2 1.2L5 15Z" /><path d="m13 6.5 3 3" /></>),
  compas: (<><circle cx="12" cy="5" r="1.8" /><path d="m11 6.6-4.5 12M13 6.6l4.5 12M8.6 14.2c2 1.3 4.8 1.3 6.8 0" /></>),
  plume: (<><path d="M19.5 4.5c-5.5 0-11 3.5-13 9l-1.5 6 6-1.5c5.5-2 9-7.5 9-13v-.5Z" /><path d="M5.5 18.5C9 13 13.5 9 18 7" /></>),
  atome: (<><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" /><ellipse cx="12" cy="12" rx="9" ry="3.8" /><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)" /><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)" /></>),
  feuille: (<><path d="M19 5C10 5 5 10 5 19c9 0 14-5 14-14Z" /><path d="M5 19c3.5-5 7-8.5 11-11" /></>),
  bulle: (<><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5Z" /><path d="M8 9h8M8 12h5" /></>),
  cerveau: (<><path d="M9.5 4.5a3 3 0 0 0-3 3A3 3 0 0 0 4.5 10a3 3 0 0 0 .7 4.5A3 3 0 0 0 8.5 19c1 0 1.8-.3 2.5-1V5.5a3 3 0 0 0-1.5-1Z" /><path d="M14.5 4.5a3 3 0 0 1 3 3A3 3 0 0 1 19.5 10a3 3 0 0 0-.7 4.5 3 3 0 0 1-3.3 4.5c-1 0-1.8-.3-2.5-1V5.5a3 3 0 0 1 1.5-1Z" /></>),
  balance: (<><path d="M12 4v16M7 20h10M12 6.5 6 8m6-1.5L18 8" /><path d="M3.5 13 6 8l2.5 5a2.7 2.7 0 0 1-5 0ZM15.5 13 18 8l2.5 5a2.7 2.7 0 0 1-5 0Z" /></>),
  pinceau: (<><path d="m14.5 4 5.5 5.5L9.5 20H4v-5.5Z" /><path d="m12.5 6 5.5 5.5M4 20c0-2 1-3 2.5-3" /></>),
  note: (<><path d="M9 18.5V6l10-2v12.5" /><circle cx="6.7" cy="18.5" r="2.3" /><circle cx="16.7" cy="16.5" r="2.3" /></>),
  ballon: (<><circle cx="12" cy="12" r="8.5" /><path d="m12 8 3.5 2.5-1.3 4.2h-4.4L8.5 10.5ZM12 3.5V8m7.5 4.5L15.5 10.5M17.7 17 14.2 14.7M12 20.5v-5.8m-7.7-2.2 4.2 2.2M6.3 17l3.5-2.3" /></>),
  doc: (<><path d="M6.5 3.5h7L18 8v12.5h-11.5Z" /><path d="M13.5 3.5V8H18M9 12.5h6M9 15.5h6M9 9.5h2" /></>),
  calendrier: (<><rect x="4" y="5.5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3.5v4M16 3.5v4M8 14h2M14 14h2M8 17h2" /></>),
  famille: (<><circle cx="8.5" cy="7.5" r="3" /><circle cx="16" cy="9" r="2.3" /><path d="M3.5 20c0-3.3 2.2-5.5 5-5.5s5 2.2 5 5.5M13.6 15.4c.7-.3 1.6-.4 2.4-.4 2.4 0 4.5 1.9 4.5 5" /></>),
  bouclier: (<><path d="M12 3.5 5 6v6c0 4.5 3 7.5 7 8.5 4-1 7-4 7-8.5V6Z" /><path d="m9 11.8 2.2 2.2 3.8-4" /></>),
  etincelle: (<><path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.8L12 18.5l-1.8-5.9-5.7-1.8L10.2 9Z" /><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z" /></>),
  telecharger: (<><path d="M12 4v10m0 0 3.5-3.5M12 14 8.5 10.5" /><path d="M4.5 16.5v2A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-2" /></>),
  deposer: (<><path d="M12 14V4m0 0 3.5 3.5M12 4 8.5 7.5" /><path d="M4.5 16.5v2A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-2" /></>),
  corbeille: (<><path d="M5 7h14M9.5 7V5h5v2M7 7l.8 12.2A1.8 1.8 0 0 0 9.6 21h4.8a1.8 1.8 0 0 0 1.8-1.8L17 7" /><path d="M10.2 11v6M13.8 11v6" /></>),
  envoi: (<><path d="m4 11.5 16-7-5.5 15-3-5.8Z" /><path d="m11.5 13.7 8.5-9.2" /></>),
  trombone: (<><path d="m19 12.5-6.8 6.8a4.5 4.5 0 0 1-6.4-6.4L13 5.7a3 3 0 0 1 4.3 4.3l-7.1 7.1a1.5 1.5 0 0 1-2.2-2.2l6.5-6.4" /></>),
  loupe: (<><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></>),
  croix: (<><path d="m6 6 12 12M18 6 6 18" /></>),
  coche: (<><path d="m5 12.5 4.5 4.5L19 7" /></>),
  horloge: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>),
  alerte: (<><path d="M12 4 2.8 19.5h18.4Z" /><path d="M12 10v4.2M12 16.8v.4" /></>),
  cadenas: (<><rect x="5.5" y="10.5" width="13" height="9.5" rx="2" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2" /></>),
  cible: (<><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" /></>),
  livre: (<><path d="M12 6.5c-1.8-1.5-4.2-2-8-2v13c3.8 0 6.2.5 8 2 1.8-1.5 4.2-2 8-2v-13c-3.8 0-6.2.5-8 2Z" /><path d="M12 6.5v13" /></>),
  info: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5M12 7.8v.4" /></>),
  courrier: (<><rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="m4.5 7 7.5 6 7.5-6" /></>),
  sortie: (<><path d="M13.5 4.5H6A1.5 1.5 0 0 0 4.5 6v12A1.5 1.5 0 0 0 6 19.5h7.5" /><path d="M10 12h9.5m0 0-3.5-3.5M19.5 12 16 15.5" /></>),
  menu: (<><path d="M4 6.5h16M4 12h16M4 17.5h10" /></>),
  fleche: (<><path d="M4 12h15m0 0-5.5-5.5M19 12l-5.5 5.5" /></>),
  plus: (<><path d="M12 5v14M5 12h14" /></>),
  oeil: (<><path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z" /><circle cx="12" cy="12" r="2.6" /></>),
  dossier: (<><path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h4L11.5 8h7A1.5 1.5 0 0 1 20 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5Z" /></>),
  telephone: (<><rect x="7" y="3.5" width="10" height="17" rx="2.5" /><path d="M10.5 18h3" /></>),
  eleve: (<><circle cx="12" cy="8" r="3.5" /><path d="M5 20c0-3.6 3-6 7-6s7 2.4 7 6" /></>),
  tableau: (<><rect x="3.5" y="4.5" width="17" height="12" rx="1.5" /><path d="M12 16.5V20M8.5 20h7M7 8.5c1.5 2 2 3.5 1.5 5M15.5 8.5c-1.5 2-2 3.5-1.5 5" /></>),
  chemin: (<><path d="M5 19.5c6.5 0 4-6.5 9-7.8 3.4-.9 5-2.3 5-4.7" /><path d="M9.5 15.2c1.7-.6 2.9-1.5 3.9-2.6" strokeDasharray="2.5 3" /><circle cx="5" cy="19.5" r="1.7" fill="currentColor" stroke="none" /><circle cx="19" cy="6" r="1.7" fill="currentColor" stroke="none" /></>),
  flamme: (<><path d="M12 3.5c.6 3.2-3.8 4.8-3.8 8.4a3.8 3.8 0 0 0 7.6 0c0-1.6-.7-2.8-1.4-3.7-.3 1.1-.9 1.8-1.9 2.2.6-2.5-.1-5.2-.5-6.9Z" /><path d="M8.5 18.8a6.3 6.3 0 0 0 7 0" /></>),
  etoile: (<><path d="m12 4 2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 9.3l5-.7Z" /></>),
  cloche: (<><path d="M6 16v-5.5a6 6 0 0 1 12 0V16l1.6 2.5H4.4Z" /><path d="M10 21a2.2 2.2 0 0 0 4 0" /></>),
  nuage: (<><path d="M7 17.5a4 4 0 0 1-.6-7.9 5.5 5.5 0 0 1 10.7 1A3.5 3.5 0 0 1 16.5 17.5Z" /><path d="m9.5 13 2 2 3.5-3.5" /></>),
  wifiCoupe: (<><path d="m4 4 16 16" /><path d="M12 19.5v.2M8.5 16a5.4 5.4 0 0 1 2.1-1.1M5 12.5a10 10 0 0 1 3-2M2 9a14 14 0 0 1 4-2.6M15.5 16a5.4 5.4 0 0 0-1-.8M19 12.5a10 10 0 0 0-4.3-2.8M22 9a14 14 0 0 0-6.3-3.4" /></>),
};

export function Icone({ nom, taille = 20, className = "" }: { nom: string; taille?: number; className?: string }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {TRACES[nom] ?? <circle cx="12" cy="12" r="8" />}
    </svg>
  );
}

/* ---------------- Primitives UI ---------------- */

export function Reveal({ children, className = "", dir = "", delay = 0 }: { children: ReactNode; className?: string; dir?: "" | "rev-l" | "rev-r"; delay?: number }) {
  const { ref, visible } = useRevele<HTMLDivElement>();
  return (
    <div ref={ref} className={`rev ${dir} ${visible ? "in" : ""} ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </div>
  );
}

export function Section({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14 ${className}`}>{children}</section>;
}

export function TitreSection({ surtitre, titre, texte }: { surtitre: string; titre: ReactNode; texte?: string }) {
  return (
    <Reveal className="mb-10 max-w-3xl">
      <p className="mb-2 font-chalk text-2xl text-or-600">{surtitre}</p>
      <h2 className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-[42px]">{titre}</h2>
      {texte && <p className="mt-4 text-[15.5px] leading-relaxed text-ink-2">{texte}</p>}
    </Reveal>
  );
}

export function Badge({ children, ton = "vert" }: { children: ReactNode; ton?: "vert" | "or" | "neutre" | "rouge" }) {
  const tons = {
    vert: "bg-vert-100 text-vert-800 border-vert-200",
    or: "bg-or-100 text-or-800 border-or-200",
    neutre: "bg-ink/5 text-ink-2 border-ink/10",
    rouge: "bg-red-50 text-red-700 border-red-200",
  };
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-bold ${tons[ton]}`}>{children}</span>;
}

export function Bouton({ children, to, onClick, variante = "primaire", type = "button", className = "", disabled }: { children: ReactNode; to?: string; onClick?: () => void; variante?: "primaire" | "or" | "fantome" | "craie"; type?: "button" | "submit"; className?: string; disabled?: boolean }) {
  const styles = {
    primaire: "bg-vert-800 text-craie hover:bg-vert-700 shadow-[0_6px_18px_-6px_rgba(11,70,50,.5)]",
    or: "bg-or-500 text-[#2b1600] hover:bg-or-400 shadow-[0_6px_18px_-6px_rgba(240,127,0,.55)]",
    fantome: "border-[1.5px] border-ink/20 text-ink hover:border-ink/50 bg-white/60",
    craie: "btn-chalk",
  };
  const cls = `inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-[14.5px] font-bold transition-all duration-200 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-50 ${styles[variante]} ${className}`;
  if (to) return <Link to={to} className={cls}>{children}</Link>;
  return <button type={type} onClick={onClick} disabled={disabled} className={cls}>{children}</button>;
}

export function Champ({ label, children, aide }: { label: string; children: ReactNode; aide?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[12.5px] font-bold uppercase tracking-wide text-ink-2">{label}</span>
      {children}
      {aide && <span className="mt-1 block text-[11.5px] text-ink-2/80">{aide}</span>}
    </label>
  );
}

export function Modale({ ouverte, onFerme, titre, children }: { ouverte: boolean; onFerme: () => void; titre: string; children: ReactNode }) {
  if (!ouverte) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-[2px]" onClick={onFerme}>
      <div className="popin max-h-[85vh] w-full max-w-2xl overflow-y-auto nicescroll rounded-2xl bg-craie p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-xl font-extrabold text-ink">{titre}</h3>
          <button onClick={onFerme} className="rounded-lg p-2 text-ink-2 hover:bg-ink/5" aria-label="Fermer"><Icone nom="croix" taille={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------------- Sélecteur de classe ---------------- */

export function SelecteurClasse() {
  const [profil, setProfil] = useStock<{ classeId: string | null }>("profil", { classeId: null });
  const groupes: { id: "college" | "lycee"; nom: string }[] = [
    { id: "college", nom: "Collège" },
    { id: "lycee", nom: "Lycée" },
  ];
  return (
    <div className="space-y-3">
      {groupes.map((g) => (
        <div key={g.id} className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 w-16 text-[11px] font-extrabold uppercase tracking-wider text-craie/70">{g.nom}</span>
          {CLASSES.filter((c) => c.groupe === g.id).map((c) => (
            <button
              key={c.id}
              onClick={() => setProfil({ classeId: profil.classeId === c.id ? null : c.id })}
              className={`btn-chalk rounded-lg px-2.5 py-1 text-[12.5px] font-bold ${profil.classeId === c.id ? "on" : ""}`}
            >
              {c.label}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

/* ---------------- Squelette de chargement (lazy-loading) ---------------- */

export function SquelettePage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <div className="squelette mb-3 h-6 w-44" />
      <div className="squelette mb-2 h-11 w-72 max-w-full" />
      <div className="squelette mb-10 h-4 w-full max-w-xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="squelette h-44" />)}
      </div>
      <p className="mt-8 text-center font-chalk text-2xl text-or-600">On prépare la salle de classe…</p>
    </div>
  );
}

/* ---------------- Layout global ---------------- */

const LIENS = [
  { to: "/", label: "Accueil", ic: "tableau" },
  { to: "/profs", label: "Profs IA", ic: "craie" },
  { to: "/outils", label: "Cours & outils", ic: "etincelle" },
  { to: "/examens", label: "Anciens sujets", ic: "doc" },
  { to: "/planner", label: "Ma semaine", ic: "calendrier" },
  { to: "/fichiers", label: "Mes fichiers", ic: "dossier" },
  { to: "/parents", label: "Espace Parents", ic: "famille" },
  { to: "/enseignant", label: "Enseignant", ic: "cible" },
];

/* Les 5 onglets de la barre mobile */
const LIENS_BAS = [
  { to: "/", label: "Accueil", ic: "tableau" },
  { to: "/outils", label: "Cours", ic: "livre" },
  { to: "/examens", label: "Sujets", ic: "doc" },
  { to: "/profs", label: "Profs IA", ic: "craie" },
  { to: "/planner", label: "Planning", ic: "calendrier" },
];

function BarreMobile() {
  const enLigne = useEnLigne();
  return (
    <nav className="bottomnav lg:hidden" aria-label="Navigation mobile">
      <div className="kente absolute inset-x-0 top-0 h-[3px] opacity-90" />
      <div className="grid grid-cols-5 px-1.5 pt-1">
        {LIENS_BAS.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.to === "/"} className={({ isActive }) => `bottomnav-item ${isActive ? "on" : ""}`}>
            <Icone nom={l.ic} taille={21} />
            <span className="text-[10px] font-bold tracking-wide">{l.label}</span>
          </NavLink>
        ))}
      </div>
      {!enLigne && (
        <p className="offline-badge mx-3 mb-2 flex items-center justify-center gap-1.5 rounded-lg px-2 py-1 text-[10.5px] font-extrabold uppercase tracking-wider">
          <Icone nom="wifiCoupe" taille={13} /> Mode hors-ligne — contenus déjà chargés disponibles
        </p>
      )}
    </nav>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const [profil, setProfil] = useStock<{ classeId: string | null }>("profil", { classeId: null });
  const [menuOuvert, setMenuOuvert] = useState(false);
  const enLigne = useEnLigne();
  const lieu = useLocation();
  useEffect(() => { setMenuOuvert(false); window.scrollTo({ top: 0 }); }, [lieu.pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <div className="ambient" />
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/85 backdrop-blur-md">
        <div className="kente h-[3px]" />
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-vert-800 text-or-400"><Icone nom="globe" taille={20} /></span>
            <span className="font-display text-[17px] font-extrabold tracking-tight text-ink">EDUK<span className="text-or-600">'</span>AFRIKA <span className="hidden text-[13px] font-body font-bold text-ink-2 sm:inline">🌍</span></span>
          </Link>
          {!enLigne && (
            <span className="offline-badge hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-wider md:inline-flex">
              <Icone nom="wifiCoupe" taille={13} /> Hors-ligne
            </span>
          )}
          <nav className="ml-auto hidden items-center gap-0.5 lg:flex">
            {LIENS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.to === "/"} className={({ isActive }) => `flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[12.5px] font-bold transition-colors ${isActive ? "bg-vert-800 text-craie" : "text-ink-2 hover:bg-ink/5 hover:text-ink"}`}>
                <Icone nom={l.ic} taille={14} /> {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 lg:ml-3">
            <select
              value={profil.classeId ?? ""}
              onChange={(e) => setProfil({ classeId: e.target.value || null })}
              className="hidden rounded-lg border-[1.5px] border-ink/15 bg-white px-2.5 py-1.5 text-[12.5px] font-bold text-ink sm:block"
              aria-label="Ma classe"
            >
              <option value="">Ma classe ?</option>
              {CLASSES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <Link to="/admin" className="hidden rounded-lg border-[1.5px] border-ink/15 px-3 py-1.5 text-[12.5px] font-bold text-ink-2 hover:border-vert-700 hover:text-vert-800 md:block">Admin</Link>
            <button className="rounded-lg border border-ink/15 p-2 lg:hidden" onClick={() => setMenuOuvert(!menuOuvert)} aria-label="Menu">
              <Icone nom={menuOuvert ? "croix" : "menu"} />
            </button>
          </div>
        </div>
        {menuOuvert && (
          <nav className="popin border-t border-ink/10 bg-paper px-4 py-3 lg:hidden">
            {LIENS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.to === "/"} className={({ isActive }) => `mb-1 flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[14px] font-bold ${isActive ? "bg-vert-800 text-craie" : "text-ink-2 hover:bg-ink/5"}`}>
                <Icone nom={l.ic} taille={17} /> {l.label}
              </NavLink>
            ))}
            <div className="mt-2 flex items-center gap-2 border-t border-ink/10 pt-3">
              <select value={profil.classeId ?? ""} onChange={(e) => setProfil({ classeId: e.target.value || null })} className="field flex-1 text-[13px] font-bold" aria-label="Ma classe">
                <option value="">Choisis ta classe…</option>
                {CLASSES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
              <Link to="/admin" className="rounded-lg border border-ink/15 px-3 py-2 text-[12.5px] font-bold text-ink-2">Admin</Link>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1 pb-28 lg:pb-0">{children}</main>

      <footer className="mt-10 border-t border-craie/10 bg-vert-950 text-craie">
        <div className="kente h-[4px]" />
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <p className="flex items-center gap-2.5 font-display text-xl font-extrabold"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-or-500 text-[#2b1600]"><Icone nom="globe" taille={19} /></span> EDUK'AFRIKA 🌍</p>
            <p className="mt-3 max-w-sm text-[13.5px] leading-relaxed text-craie/70">Compagnon open source de l'élève ivoirien, du collège au lycée — conçu strictement sur le système éducatif de la Côte d'Ivoire : programmes officiels, classes et séries réelles, examens BEPC & BAC. Installable sur ton téléphone, utilisable hors-ligne.</p>
            <p className="mt-4 flex flex-wrap items-center gap-2">
              <Badge ton="or">Licence MIT — open source</Badge>
              <Badge ton="vert">Aucune fausse statistique</Badge>
              <Badge ton="neutre"><Icone nom="nuage" taille={12} /> PWA · hors-ligne</Badge>
            </p>
          </div>
          <div>
            <p className="font-display text-[13px] font-extrabold uppercase tracking-wider text-or-400">Explorer</p>
            <ul className="mt-3 space-y-2 text-[13.5px] text-craie/75">
              {LIENS.slice(1).map((l) => <li key={l.to}><Link to={l.to} className="transition-colors hover:text-or-400">{l.label}</Link></li>)}
              <li><Link to="/admin" className="transition-colors hover:text-or-400">Administration</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-display text-[13px] font-extrabold uppercase tracking-wider text-or-400">Notre charte</p>
            <ul className="mt-3 space-y-2 text-[13.5px] leading-relaxed text-craie/75">
              <li>✓ 100 % programme ivoirien</li>
              <li>✓ Sujets d'examens réels uniquement — jamais inventés</li>
              <li>✓ Les Profs IA disent « je ne sais pas » plutôt que d'inventer</li>
              <li>✓ Tes fichiers restent privés, par matière et par date</li>
              <li>✓ Code ouvert sous licence MIT</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-craie/10 py-4 text-center text-[12px] text-craie/50">
          EDUK'AFRIKA — fait avec les enseignants, pour les élèves de Côte d'Ivoire · <Link to="/licence" className="underline decoration-or-500/60 underline-offset-2 hover:text-or-400">Licence MIT</Link>
        </div>
      </footer>

      <BarreMobile />
    </div>
  );
}

export { classeLabel };
