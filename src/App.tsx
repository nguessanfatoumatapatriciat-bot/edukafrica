import { lazy, Suspense } from "react";
import { HashRouter, Routes, Route } from "react-router-dom";
import { Layout, Section, TitreSection, Icone, Reveal, SquelettePage } from "./components";

/* Chargement à la demande : chaque page (et ses bibliothèques lourdes)
   n'est téléchargée que lorsqu'on l'ouvre — démarrage rapide même avec
   une connexion limitée. */
const Home = lazy(() => import("./pages/Home"));
const Prof = lazy(() => import("./pages/Prof"));
const ListeProfs = lazy(() => import("./pages/Prof").then((m) => ({ default: m.ListeProfs })));
const Tools = lazy(() => import("./pages/Tools"));
const Examens = lazy(() => import("./pages/Examens"));
const Planner = lazy(() => import("./pages/Planner"));
const Fichiers = lazy(() => import("./pages/Fichiers"));
const Parents = lazy(() => import("./pages/Parents"));
const Enseignant = lazy(() => import("./pages/Enseignant"));
const Admin = lazy(() => import("./pages/Admin"));

function Licence() {
  return (
    <Section>
      <TitreSection surtitre="Transparence totale" titre={<>Licence <span className="text-vert-700">MIT</span> — open source</>} texte="EDUK'AFRIKA est un bien commun : le code est ouvert, vérifiable et réutilisable par toute école, toute association, tout développeur." />
      <Reveal>
        <div className="card rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-vert-800 text-or-400"><Icone nom="bouclier" taille={22} /></span>
            <div>
              <h3 className="font-display text-lg font-extrabold text-ink">The MIT License (MIT)</h3>
              <p className="text-[12.5px] text-ink-2">Copyright (c) 2025–2026 La communauté EDUK'AFRIKA</p>
            </div>
          </div>
          <div className="nicescroll mt-5 max-h-72 overflow-y-auto rounded-xl bg-ink/5 p-5 font-mono text-[12px] leading-relaxed text-ink-2">
            Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:<br /><br />
            The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.<br /><br />
            THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
          </div>
          <ul className="mt-5 grid gap-2 text-[13px] text-ink-2 sm:grid-cols-2">
            <li className="flex gap-2"><Icone nom="coche" taille={15} className="mt-0.5 shrink-0 text-vert-600" /> Utiliser, étudier, modifier, partager — librement</li>
            <li className="flex gap-2"><Icone nom="coche" taille={15} className="mt-0.5 shrink-0 text-vert-600" /> Adaptation encouragée au contexte ivoirien et africain</li>
            <li className="flex gap-2"><Icone nom="coche" taille={15} className="mt-0.5 shrink-0 text-vert-600" /> Les contenus pédagogiques vérifiés restent la référence</li>
            <li className="flex gap-2"><Icone nom="coche" taille={15} className="mt-0.5 shrink-0 text-vert-600" /> Les documents officiels appartiennent à leurs auteurs (DECO, MENA)</li>
          </ul>
        </div>
      </Reveal>
    </Section>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Layout>
        <Suspense fallback={<SquelettePage />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/profs" element={<ListeProfs />} />
            <Route path="/profs/:matiereId" element={<Prof />} />
            <Route path="/outils" element={<Tools />} />
            <Route path="/examens" element={<Examens />} />
            <Route path="/planner" element={<Planner />} />
            <Route path="/fichiers" element={<Fichiers />} />
            <Route path="/parents" element={<Parents />} />
            <Route path="/enseignant" element={<Enseignant />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/licence" element={<Licence />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </Suspense>
      </Layout>
    </HashRouter>
  );
}
