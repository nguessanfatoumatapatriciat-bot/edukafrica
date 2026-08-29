import { MATIERES } from "../data";
import { Section, TitreSection, Icone, Bouton, SelecteurClasse, Reveal } from "../components";
import { Link } from "react-router-dom";

export default function Home() {
  return (
    <>
      {/* ---------- Ouverture : le tableau de la rentrée ---------- */}
      <section className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6">
        <div className="chalkboard overflow-hidden rounded-3xl">
          <div className="relative z-10 grid gap-8 p-7 sm:p-10 lg:grid-cols-[1.25fr_1fr] lg:p-14">
            <div>
              <p className="font-chalk text-3xl text-or-400 sm:text-4xl">Rentrée 2025 – 2026 · Abidjan 🇨🇮</p>
              <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.02] tracking-tight text-craie sm:text-6xl">
                Ton année scolaire, <span className="text-or-400">bien accompagnée</span>, du collège au lycée.
              </h1>
              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-craie/80">
                13 Profs IA spécialisés dans le programme ivoirien, de vrais sujets BEPC & BAC, des exposés,
                des résumés, un planificateur — et un espace parents sécurisé. <strong className="text-craie">Open source, licence MIT.</strong>
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Bouton to="/profs" variante="or"><Icone nom="craie" taille={17} /> Choisir mon prof</Bouton>
                <Bouton to="/examens" variante="craie"><Icone nom="doc" taille={17} /> Anciens sujets</Bouton>
              </div>
              <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px] font-bold text-craie/60">
                <span className="flex items-center gap-1.5"><Icone nom="coche" taille={13} className="text-or-400" /> Aucune fausse statistique</span>
                <span className="flex items-center gap-1.5"><Icone nom="coche" taille={13} className="text-or-400" /> Sujets réels uniquement</span>
                <span className="flex items-center gap-1.5"><Icone nom="coche" taille={13} className="text-or-400" /> 100 % système ivoirien</span>
              </p>
            </div>
            <div className="rounded-2xl border-[1.5px] border-dashed border-craie/30 bg-vert-950/40 p-5 sm:p-6">
              <p className="font-chalk text-2xl text-craie">Je suis en classe de…</p>
              <p className="mt-1 text-[12px] text-craie/60">Choisis ton niveau : chaque Prof IA adaptera ses explications à ton programme.</p>
              <div className="mt-4"><SelecteurClasse /></div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Bande des matières ---------- */}
      <div className="marquee mt-10 overflow-hidden border-y border-ink/10 bg-vert-950 py-3">
        <div className="marquee-track">
          {[0, 1].map((k) => (
            <div key={k} className="flex items-center" aria-hidden={k === 1}>
              {MATIERES.map((m) => (
                <Link key={k + m.id} to={`/profs/${m.id}`} className="flex items-center gap-2.5 px-5 text-[13px] font-bold text-craie/80 transition-colors hover:text-or-400">
                  <span className="h-2 w-2 rounded-full" style={{ background: m.teinte }} /> {m.nom}
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ---------- Les profs IA ---------- */}
      <Section>
        <TitreSection
          surtitre="Chacun son chat, chacun son programme"
          titre={<>13 Profs IA, <span className="text-vert-700">un par matière</span></>}
          texte="Chaque professeur est une conversation privée, calée sur ta classe et sur ton niveau. Envoie-lui une photo d'exercice, un PDF ou un DOCX : il lit réellement le document et t'aide sur ce qu'il a lu — rien d'autre."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MATIERES.slice(0, 6).map((m, i) => (
            <Reveal key={m.id} delay={(i % 3) * 70}>
              <Link to={`/profs/${m.id}`} className="card card-tab block h-full rounded-2xl p-5" style={{ "--tab": m.teinte } as React.CSSProperties}>
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl text-white" style={{ background: m.teinte }}><Icone nom={m.icone} taille={22} /></span>
                  <Icone nom="fleche" taille={17} className="text-ink/25 transition-transform group-hover:translate-x-1" />
                </div>
                <h3 className="mt-3.5 font-display text-[17px] font-extrabold text-ink">{m.nom}</h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">{m.description}</p>
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-vert-50 px-2.5 py-1 text-[11px] font-extrabold text-vert-800"><Icone nom="trombone" taille={12} /> Lit photos, PDF & DOCX</p>
              </Link>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-6 text-center">
          <Bouton to="/profs" variante="fantome">Voir les 13 professeurs <Icone nom="fleche" taille={16} /></Bouton>
        </Reveal>
      </Section>

      {/* ---------- Outils : bento asymétrique ---------- */}
      <Section className="pt-0">
        <TitreSection surtitre="Travailler mieux, pas plus tard" titre={<>Ta boîte à <span className="text-vert-700">outils</span></>} />
        <div className="grid gap-4 md:grid-cols-3">
          <Reveal dir="rev-l" className="md:col-span-2 md:row-span-2">
            <Link to="/outils" className="card card-tab flex h-full flex-col justify-between rounded-2xl p-7" style={{ "--tab": "#f07f00" } as React.CSSProperties}>
              <div>
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-or-500 text-[#2b1600]"><Icone nom="etincelle" taille={24} /></span>
                <h3 className="mt-4 font-display text-2xl font-extrabold text-ink">Générateur d'exposés & résumeur de cours</h3>
                <p className="mt-2 max-w-lg text-[13.5px] leading-relaxed text-ink-2">Un plan d'exposé adapté à ton niveau (2 parties au collège, 3 au lycée) sur des thèmes ivoiriens. Et un résumeur extractif : les phrases-clés de TON texte, rien d'inventé.</p>
              </div>
              <div className="mt-6 flex flex-wrap gap-1.5">
                {["Le cacao en Côte d'Ivoire", "Le port d'Abidjan", "La photosynthèse", "Les parcs nationaux"].map((t) => (
                  <span key={t} className="rounded-full bg-ink/5 px-2.5 py-1 text-[11.5px] font-bold text-ink-2">{t}</span>
                ))}
              </div>
            </Link>
          </Reveal>
          <Reveal dir="rev-r">
            <Link to="/planner" className="card card-tab block h-full rounded-2xl p-6" style={{ "--tab": "#177a53" } as React.CSSProperties}>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-vert-800 text-or-400"><Icone nom="calendrier" taille={22} /></span>
              <h3 className="mt-3.5 font-display text-lg font-extrabold text-ink">Ma semaine</h3>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">Révisions et devoirs planifiés jour par jour, matière par matière. Enregistré sur ton appareil.</p>
            </Link>
          </Reveal>
          <Reveal dir="rev-r" delay={80}>
            <Link to="/fichiers" className="card card-tab block h-full rounded-2xl p-6" style={{ "--tab": "#0e7490" } as React.CSSProperties}>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-vert-800 text-or-400"><Icone nom="dossier" taille={22} /></span>
              <h3 className="mt-3.5 font-display text-lg font-extrabold text-ink">Mes fichiers</h3>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">Tes photos et documents, privés, classés par matière et par date — séparés des documents officiels.</p>
            </Link>
          </Reveal>
        </div>
      </Section>

      {/* ---------- Anciens sujets : projecteur ---------- */}
      <Section className="pt-0">
        <Reveal>
          <div className="chalkboard overflow-hidden rounded-3xl">
            <div className="relative z-10 grid gap-8 p-7 sm:p-10 lg:grid-cols-[1.3fr_1fr]">
              <div>
                <p className="font-chalk text-2xl text-or-400">L'archive des examens</p>
                <h3 className="mt-1 font-display text-3xl font-extrabold text-craie sm:text-4xl">De vrais sujets BEPC & BAC, jamais inventés</h3>
                <p className="mt-4 text-[14px] leading-relaxed text-craie/80">
                  Année → Examen → Série → Matière. Chaque fiche indique sa source (DECO) et son année ;
                  sans corrigé officiel, la mention « <strong className="text-craie">Corrigé officiel non disponible</strong> » s'affiche — on ne fabrique jamais un faux corrigé.
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {["BEPC 2024", "BAC D 2024", "BAC A 2023", "BAC C 2024"].map((s) => (
                    <span key={s} className="rounded-lg border border-craie/25 px-3 py-1.5 text-[12px] font-extrabold text-craie/85">{s}</span>
                  ))}
                </div>
              </div>
              <div className="flex flex-col items-start justify-center gap-4">
                <div className="w-full rounded-2xl border border-craie/20 bg-vert-950/50 p-5">
                  <p className="font-chalk text-xl text-craie">Série A · C · D — 6e → Tle</p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-craie/70">Filtre par année, série et matière pour retrouver exactement ton niveau.</p>
                </div>
                <Bouton to="/examens" variante="or"><Icone nom="loupe" taille={17} /> Explorer le catalogue</Bouton>
              </div>
            </div>
          </div>
        </Reveal>
      </Section>

      {/* ---------- Charte + parents ---------- */}
      <Section className="pt-0">
        <div className="grid gap-6 lg:grid-cols-2">
          <Reveal dir="rev-l">
            <div className="card h-full rounded-3xl p-8">
              <p className="font-chalk text-2xl text-or-600">Notre parole d'honneur</p>
              <h3 className="mt-1 font-display text-2xl font-extrabold text-ink">La charte anti-blabla</h3>
              <ul className="mt-5 space-y-3.5 text-[13.5px] leading-relaxed text-ink-2">
                {[
                  ["bouclier", "Zéro fausse statistique : pas de « X élèves inscrits » ni de « Y % de réussite » inventés. Des données réelles, ou rien."],
                  ["doc", "Sujets d'examen authentiques uniquement — téléversés par les écoles, avec source et année. Le reste est affiché « numérisation en cours »."],
                  ["craie", "Un Prof IA qui ne sait pas le dit lui-même. Jamais de contenu inventé, jamais de redirection vers une « IA principale »."],
                  ["globe", "Strictement ivoirien : programmes, classes, séries et examens du système éducatif de Côte d'Ivoire."],
                ].map(([ic, t]) => (
                  <li key={ic} className="flex gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-vert-100 text-vert-800"><Icone nom={ic} taille={16} /></span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal dir="rev-r">
            <div className="card h-full rounded-3xl border-or-200 bg-or-50/60 p-8">
              <p className="font-chalk text-2xl text-or-700">Pour les familles</p>
              <h3 className="mt-1 font-display text-2xl font-extrabold text-ink">L'Espace Parents, sans Google</h3>
              <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2">
                Connexion avec le code parent remis par l'école + téléphone/e-mail + mot de passe personnel
                (empreinte SHA-256, jamais en clair). Notes, absences, emploi du temps, devoirs, annonces et messages enseignants — en lecture seule.
              </p>
              <ul className="mt-4 space-y-2 text-[12.5px] font-bold text-or-800">
                <li>✓ 5 essais max, puis blocage temporaire</li>
                <li>✓ Un parent ne voit que ses enfants</li>
                <li>✓ Codes créés et désactivés par l'école</li>
              </ul>
              <div className="mt-6 flex flex-wrap gap-3">
                <Bouton to="/parents" variante="or"><Icone nom="famille" taille={17} /> Entrer dans l'Espace Parents</Bouton>
                <Bouton to="/licence" variante="fantome">Licence open source</Bouton>
              </div>
            </div>
          </Reveal>
        </div>
      </Section>
    </>
  );
}
