import { useState } from "react";
import { MATIERES, THEMES_EXPOSE, CLASSES, classeLabel } from "../data";
import { useStock, resumeTexte } from "../lib";
import { Section, TitreSection, Badge, Icone, Bouton, Champ, Reveal } from "../components";

export default function Tools() {
  const [outil, setOutil] = useState<"expose" | "resume">("expose");
  return (
    <Section>
      <TitreSection surtitre="Ta boîte à outils" titre={<>Exposés & <span className="text-vert-700">résumés</span></>} texte="Deux outils qui respectent la charte du site : ils produisent des structures et extraient des phrases RÉELLEMENT présentes dans ton texte — jamais de contenu inventé." />
      <div className="mb-8 flex gap-1.5 rounded-xl bg-ink/5 p-1">
        <button onClick={() => setOutil("expose")} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[14px] font-bold transition-colors ${outil === "expose" ? "bg-vert-800 text-craie" : "text-ink-2 hover:text-ink"}`}><Icone nom="etincelle" taille={16} /> Générateur d'exposés</button>
        <button onClick={() => setOutil("resume")} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[14px] font-bold transition-colors ${outil === "resume" ? "bg-vert-800 text-craie" : "text-ink-2 hover:text-ink"}`}><Icone nom="livre" taille={16} /> Résumeur de cours</button>
      </div>
      {outil === "expose" ? <Exposes /> : <Resumeur />}
    </Section>
  );
}

function Exposes() {
  const [profil] = useStock<{ classeId: string | null }>("profil", { classeId: null });
  const [theme, setTheme] = useState(THEMES_EXPOSE[0]);
  const [themeLibre, setThemeLibre] = useState("");
  const [niveau, setNiveau] = useState(profil.classeId ?? "3e");
  const [matiereId, setMatiereId] = useState("histoire");
  const [plan, setPlan] = useState<string | null>(null);

  const themeFinal = themeLibre.trim() || theme;
  const estCollege = niveau.length <= 2;

  const generer = () => {
    const m = MATIERES.find((x) => x.id === matiereId);
    const nbParties = estCollege ? 2 : 3;
    const lignes = [
      `# Plan d'exposé : ${themeFinal}`,
      `**Niveau :** ${classeLabel(niveau)} · **Matière de rattachement suggérée :** ${m?.nom} · **Durée conseillée :** ${estCollege ? "10 minutes" : "15 minutes"}\n`,
      `## Introduction (1 à 2 minutes)`,
      `- **Accroche :** une question, un chiffre vérifié ou une image forte en lien avec « ${themeFinal} ».`,
      `- **Présentation du sujet :** définis les mots importants du titre, situe le thème (époque, lieu, enjeu).`,
      `- **Annonce du plan :** « Dans un premier temps… puis… ${nbParties === 3 ? "enfin…" : ""} »`,
    ];
    const parties = [
      ["Comprendre : définitions, contexte et faits essentiels", ["Présenter les notions clés avec des définitions simples et exactes", "Situer le thème dans son contexte (historique, géographique ou scientifique)", "Donner 2 ou 3 faits vérifiés, avec leur source (manuel, site officiel, enseignant)"]],
      ["Analyser : causes, fonctionnement et exemples de chez nous", ["Expliquer les causes / le fonctionnement avec un schéma ou un tableau", "Illustrer avec des exemples ivoiriens précis (régions, fleuves, cultures, villes)", "Relier le thème au programme de la classe et aux attentes de l'enseignant"]],
      ["Bilan : enjeux, limites et ouverture", ["Résumer les points forts du thème et ses limites ou dangers", "Ouvrir sur l'avenir : que peut-on faire, individuellement et collectivement ?", "Terminer par une phrase forte qui reprend la question de départ"]],
    ].slice(0, nbParties);
    parties.forEach(([titre, points], i) => {
      lignes.push(``, `## Partie ${i + 1} — ${titre}`);
      (points as string[]).forEach((p) => lignes.push(`- ${p}`));
    });
    lignes.push(
      ``, `## Conclusion (1 minute)`,
      `- Reprendre l'essentiel en 2 phrases, sans ajouter d'idée nouvelle.`,
      `- Répondre clairement à la question posée par le sujet.`,
      `- Ouvrir sur une question pour la classe (elle peut lancer le débat avec le professeur).`,
      ``, `## Conseils de présentation`,
      `- Prépare une fiche par partie : jamais de phrases complètes à lire.`,
      `- Parle debout, regarde la classe, articule.`,
      `- Si tu utilises des chiffres : cite toujours leur source. Un chiffre sans source = à supprimer.`,
      `- Entraîne-toi une fois à voix haute avec un chronomètre, en adaptant la profondeur à ton niveau (${classeLabel(niveau)}).`,
      ``, `> Ce plan est une structure de travail : le contenu précis (dates, chiffres, exemples) doit venir de tes recherches vérifiées dans le manuel et les documents de cours.`
    );
    setPlan(lignes.join("\n"));
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
      <Reveal dir="rev-l" className="self-start">
        <div className="card rounded-2xl p-6">
          <h3 className="font-display text-lg font-extrabold text-ink">1. Choisis ton thème</h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {THEMES_EXPOSE.map((t) => (
              <button key={t} onClick={() => { setTheme(t); setThemeLibre(""); }} className={`rounded-lg border-[1.5px] px-2.5 py-1.5 text-[12px] font-bold transition-colors ${themeFinal === t && !themeLibre ? "border-or-500 bg-or-100 text-or-800" : "border-ink/12 bg-white text-ink-2 hover:border-or-400"}`}>{t}</button>
            ))}
          </div>
          <div className="mt-4 space-y-4">
            <Champ label="…ou ton propre thème"><input className="field" value={themeLibre} onChange={(e) => setThemeLibre(e.target.value)} placeholder="Ex. : Le rôle du port d'Abidjan dans l'économie" /></Champ>
            <div className="grid grid-cols-2 gap-3">
              <Champ label="Ton niveau">
                <select className="field" value={niveau} onChange={(e) => setNiveau(e.target.value)}>{CLASSES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
              </Champ>
              <Champ label="Matière">
                <select className="field" value={matiereId} onChange={(e) => setMatiereId(e.target.value)}>{MATIERES.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}</select>
              </Champ>
            </div>
            <Bouton onClick={generer} variante="or" className="w-full"><Icone nom="etincelle" taille={18} /> Générer le plan complet</Bouton>
          </div>
        </div>
      </Reveal>
      <Reveal dir="rev-r">
        <div className="card h-full rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold text-ink">2. Ton plan d'exposé</h3>
            {plan && <Badge ton="vert"><Icone nom="coche" taille={12} /> Prêt à personnaliser</Badge>}
          </div>
          {plan ? (
            <div className="popin nicescroll mt-4 max-h-[560px] overflow-y-auto whitespace-pre-line rounded-xl border border-ink/10 bg-vert-50/50 p-5 text-[13.5px] leading-relaxed text-ink">{plan}</div>
          ) : (
            <div className="mt-4 flex h-64 flex-col items-center justify-center rounded-xl border-2 border-dashed border-ink/15 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-or-100 text-or-600"><Icone nom="etincelle" taille={26} /></span>
              <p className="mt-3 max-w-xs text-[13.5px] text-ink-2">Choisis un thème et ton niveau, puis clique sur « Générer » : le plan s'adapte (2 parties au collège, 3 au lycée).</p>
            </div>
          )}
        </div>
      </Reveal>
    </div>
  );
}

function Resumeur() {
  const [texte, setTexte] = useState("");
  const [nb, setNb] = useState(5);
  const [resultat, setResultat] = useState<ReturnType<typeof resumeTexte> | null>(null);

  const lancer = () => setResultat(resumeTexte(texte, nb));
  const compression = resultat && resultat.nbMots > 0 ? Math.round(((1 - resultat.phrasesCle.reduce((s, p) => s + p.texte.split(" ").length, 0) / resultat.nbMots) * 100)) : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Reveal dir="rev-l">
        <div className="card rounded-2xl p-6">
          <h3 className="font-display text-lg font-extrabold text-ink">Colle ton cours ou ton texte</h3>
          <textarea className="field nicescroll mt-3 h-64 resize-none text-[13.5px] leading-relaxed" value={texte} onChange={(e) => setTexte(e.target.value)} placeholder="Ex. : le chapitre d'Histoire-Géographie sur la colonisation, ton cours de SVT recopié, un article documentaire…" />
          <div className="mt-4 flex items-end gap-4">
            <Champ label={`Points clés à extraire : ${nb}`}>
              <input type="range" min={3} max={8} value={nb} onChange={(e) => setNb(Number(e.target.value))} className="w-40 accent-vert-700" />
            </Champ>
            <Bouton onClick={lancer} disabled={texte.trim().length < 200} className="ml-auto"><Icone nom="livre" taille={17} /> Résumer</Bouton>
          </div>
          {texte.trim().length > 0 && texte.trim().length < 200 && <p className="mt-3 text-[12.5px] text-or-700">Encore un peu de texte (au moins 200 caractères) pour un résumé fiable.</p>}
        </div>
      </Reveal>
      <Reveal dir="rev-r">
        <div className="card h-full rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-extrabold text-ink">Les points clés pour réviser</h3>
            {resultat && <Badge ton="vert">≈ {compression} % plus court</Badge>}
          </div>
          {resultat ? (
            <div className="popin mt-4">
              <ol className="space-y-3">
                {resultat.phrasesCle.map((p, i) => (
                  <li key={i} className="flex gap-3 rounded-xl border border-ink/8 bg-vert-50/60 p-3.5 text-[13.5px] leading-relaxed text-ink">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-vert-800 font-display text-[12.5px] font-extrabold text-or-400">{i + 1}</span>
                    {p.texte}
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-[12px] leading-relaxed text-ink-2">Méthode extractive : chaque point est une phrase <strong>réellement présente</strong> dans ton texte ({resultat.nbPhrases} phrases analysées, {resultat.nbMots} mots), choisie pour son poids dans le document. Rien n'a été réécrit ni inventé.</p>
            </div>
          ) : (
            <div className="mt-4 flex h-64 flex-col items-center justify-center rounded-xl border-2 border-dashed border-ink/15 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-vert-100 text-vert-700"><Icone nom="livre" taille={26} /></span>
              <p className="mt-3 max-w-xs text-[13.5px] text-ink-2">Le résumé apparaîtra ici : des phrases-clés numérotées, dans l'ordre du texte, prêtes à transformer en fiche de révision.</p>
            </div>
          )}
        </div>
      </Reveal>
    </div>
  );
}
