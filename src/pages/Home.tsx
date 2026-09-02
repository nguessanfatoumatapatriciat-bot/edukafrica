import { MATIERES, SUJETS_SEED } from "../data";
import { Section, Icone, Bouton, SelecteurClasse, Reveal, Badge } from "../components";
import { Link } from "react-router-dom";

export default function Home() {
  return (
    <>
      {/* Ouverture tableau noir — la craie d'abord */}
      <div className="chalkboard overflow-hidden">
        <div className="relative z-10 mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <p className="font-chalk text-3xl text-or-400 sm:text-4xl">Rentrée 2025 – 2026 · Côte d'Ivoire 🇨🇮</p>
            <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.04] tracking-tight text-craie sm:text-6xl">
              Ton année scolaire,<br />
              <span className="relative inline-block text-or-400">
                accompagnée
                <svg className="draw in absolute -bottom-2 left-0 w-full" viewBox="0 0 300 14" fill="none" aria-hidden="true"><path d="M3 10C70 3 230 3 297 8" stroke="#f07f00" strokeWidth="4" strokeLinecap="round" /></svg>
              </span>{" "}
              de la 6e à la Tle&nbsp;D.
            </h1>
            <p className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-craie/80">
              Des <strong className="text-craie">Profs IA spécialisés par matière</strong> qui lisent réellement tes photos d'exercices,
              de <strong className="text-craie">vrais sujets BEPC & BAC</strong> avec leur source, un planificateur de semaine et un espace
              pour tes parents — le tout <strong className="text-craie">strictement calé sur le programme ivoirien</strong>, open source, et utilisable hors-ligne.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Bouton to="/profs" variante="or"><Icone nom="craie" taille={18} /> Choisir mon Prof IA</Bouton>
              <Bouton to="/examens" variante="craie"><Icone nom="doc" taille={18} /> Anciens sujets officiels</Bouton>
            </div>
            <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] font-bold text-craie/70">
              <span className="flex items-center gap-1.5"><Icone nom="bouclier" taille={15} className="text-or-400" /> Aucune fausse statistique</span>
              <span className="flex items-center gap-1.5"><Icone nom="etincelle" taille={15} className="text-or-400" /> Licence MIT — code ouvert</span>
              <span className="flex items-center gap-1.5"><Icone nom="nuage" taille={15} className="text-or-400" /> Installable · hors-ligne</span>
            </p>
          </div>
          <div className="self-center rounded-3xl border-2 border-dashed border-craie/30 bg-vert-950/40 p-6">
            <p className="font-chalk text-2xl text-or-400">Je suis en classe de…</p>
            <p className="mt-1 text-[12.5px] text-craie/70">Choisis ton niveau : les Profs IA, les conseils et les sujets s'adaptent.</p>
            <div className="mt-4"><SelecteurClasse /></div>
          </div>
        </div>
      </div>

      {/* Ruban des matières */}
      <div className="marquee overflow-hidden border-y border-ink/10 bg-vert-900 py-3">
        <div className="marquee-track">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center">
              {MATIERES.map((m) => (
                <span key={m.id + k} className="mx-5 flex items-center gap-2 text-[13px] font-bold uppercase tracking-wider text-craie/80">
                  <span className="h-2 w-2 rounded-full" style={{ background: m.teinte }} /> {m.nom}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Les 13 Profs IA */}
      <Section>
        <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="mb-2 font-chalk text-2xl text-or-600">Chacun sa matière, chacun son chat</p>
            <h2 className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-[42px]">
              13 <span className="text-vert-700">Profs IA</span>, isolés par matière
            </h2>
            <p className="mt-4 text-[15.5px] leading-relaxed text-ink-2">Un historique privé par matière, un ton pédagogique propre, des connaissances vérifiées du programme ivoirien — et un Prof qui lit tes photos, PDF et DOCX plutôt que d'inventer.</p>
          </div>
          <Bouton to="/profs" variante="primaire">Tous les profs <Icone nom="fleche" taille={16} /></Bouton>
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MATIERES.slice(0, 8).map((m, i) => (
            <Reveal key={m.id} delay={(i % 4) * 70}>
              <Link to={`/profs/${m.id}`} className="card card-tab block h-full rounded-2xl p-5" style={{ "--tab": m.teinte } as React.CSSProperties}>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl text-white" style={{ background: m.teinte }}><Icone nom={m.icone} taille={22} /></span>
                <h3 className="mt-3 font-display text-[16.5px] font-extrabold text-ink">{m.nom}</h3>
                <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-ink-2">{m.description}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Bento des outils */}
      <Section className="!pt-0">
        <div className="grid gap-4 lg:grid-cols-3">
          <Reveal dir="rev-l" className="lg:col-span-2">
            <div className="chalkboard relative h-full overflow-hidden rounded-3xl p-8">
              <div className="relative z-10 max-w-lg">
                <p className="font-chalk text-2xl text-or-400">La règle n°1 du site</p>
                <h3 className="mt-1 font-display text-2xl font-extrabold text-craie sm:text-3xl">Jamais un sujet inventé, jamais une réponse inventée.</h3>
                <p className="mt-3 text-[14px] leading-relaxed text-craie/80">Chaque fiche d'ancien sujet indique son année et sa source. Si le corrigé officiel n'existe pas, on l'écrit. Si le Prof IA ne sait pas, il le dit — sans te renvoyer vers une autre IA.</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Badge ton="or"><Icone nom="bouclier" taille={12} /> Anti-hallucination</Badge>
                  <Badge ton="vert"><Icone nom="doc" taille={12} /> Sources vérifiables</Badge>
                </div>
              </div>
            </div>
          </Reveal>
          <Reveal dir="rev-r">
            <div className="grid h-full gap-4">
              <Link to="/outils" className="card card-tab block rounded-2xl p-5" style={{ "--tab": "#f07f00" } as React.CSSProperties}>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-or-500 text-[#2b1600]"><Icone nom="etincelle" taille={20} /></span>
                <h3 className="mt-2.5 font-display text-[16px] font-extrabold text-ink">Exposés & résumés</h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">Plans adaptés à ton niveau, résumés qui ne réécrivent jamais ton texte.</p>
              </Link>
              <Link to="/planner" className="card card-tab block rounded-2xl p-5" style={{ "--tab": "#177a53" } as React.CSSProperties}>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-vert-800 text-or-400"><Icone nom="calendrier" taille={20} /></span>
                <h3 className="mt-2.5 font-display text-[16px] font-extrabold text-ink">Ma semaine</h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">30 minutes par matière valent mieux qu'une nuit blanche.</p>
              </Link>
              <Link to="/parents" className="card card-tab block rounded-2xl p-5" style={{ "--tab": "#0e7490" } as React.CSSProperties}>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0e7490] text-white"><Icone nom="famille" taille={20} /></span>
                <h3 className="mt-2.5 font-display text-[16px] font-extrabold text-ink">Espace Parents</h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">Code école + e-mail + mot de passe. Jamais de compte Google.</p>
              </Link>
            </div>
          </Reveal>
        </div>
      </Section>

      {/* Spotlight anciens sujets */}
      <Section className="!pt-0">
        <Reveal>
          <div className="card grid gap-6 rounded-3xl p-7 sm:p-9 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="mb-2 font-chalk text-2xl text-or-600">Archives officielles</p>
              <h2 className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-ink">
                S'entraîner sur de <span className="text-vert-700">vrais sujets</span> BEPC & BAC
              </h2>
              <p className="mt-3 text-[14.5px] leading-relaxed text-ink-2">Année → Examen → Série → Matière. {SUJETS_SEED.length} fiches d'archives DECO déjà référencées ; chaque fichier publié provient d'un téléversement réel de l'école, avec sa source affichée.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Bouton to="/examens" variante="primaire"><Icone nom="loupe" taille={17} /> Explorer le catalogue</Bouton>
                <Bouton to="/admin" variante="fantome"><Icone nom="deposer" taille={17} /> Publier un sujet réel</Bouton>
              </div>
            </div>
            <div className="space-y-2.5 self-center">
              {SUJETS_SEED.slice(0, 4).map((s) => (
                <div key={s.id} className="flex items-center gap-3 rounded-xl border border-ink/10 bg-white px-4 py-3">
                  <span className="font-display text-xl font-extrabold text-vert-700">{s.annee}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold text-ink">{s.examen}{s.serie ? ` · Série ${s.serie}` : ""}</p>
                    <p className="text-[11.5px] text-ink-2">{MATIERES.find((m) => m.id === s.matiereId)?.nom}</p>
                  </div>
                  <Badge ton="neutre">Numérisation</Badge>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </Section>
    </>
  );
}
