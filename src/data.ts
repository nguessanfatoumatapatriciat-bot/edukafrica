/* =====================================================================
   EDUK'AFRIKA — Référentiel du système éducatif ivoirien + espace école
   ===================================================================== */

export interface Classe { id: string; label: string; groupe: "college" | "lycee"; }

export const CLASSES: Classe[] = [
  { id: "6e", label: "6e", groupe: "college" },
  { id: "5e", label: "5e", groupe: "college" },
  { id: "4e", label: "4e", groupe: "college" },
  { id: "3e", label: "3e", groupe: "college" },
  { id: "2ndeA", label: "2nde A", groupe: "lycee" },
  { id: "2ndeC", label: "2nde C", groupe: "lycee" },
  { id: "2ndeD", label: "2nde D", groupe: "lycee" },
  { id: "1ereA", label: "1ère A", groupe: "lycee" },
  { id: "1ereC", label: "1ère C", groupe: "lycee" },
  { id: "1ereD", label: "1ère D", groupe: "lycee" },
  { id: "tleA", label: "Tle A", groupe: "lycee" },
  { id: "tleC", label: "Tle C", groupe: "lycee" },
  { id: "tleD", label: "Tle D", groupe: "lycee" },
];

export const classeLabel = (id: string | null) => CLASSES.find((c) => c.id === id)?.label ?? "classe non précisée";

export interface Matiere {
  id: string; nom: string; icone: string; teinte: string;
  groupes: ("college" | "lycee")[]; description: string; tonProf: string;
}

export const MATIERES: Matiere[] = [
  { id: "mathematiques", nom: "Mathématiques", icone: "compas", teinte: "#177a53", groupes: ["college", "lycee"], description: "Calcul, algèbre, géométrie, fonctions, probabilités — de la 6e à la Tle C.", tonProf: "rigoureux et méthodique : je montre toujours la méthode avant le résultat, j'explique chaque étape et je fais vérifier la réponse." },
  { id: "francais", nom: "Français", icone: "plume", teinte: "#b45300", groupes: ["college", "lycee"], description: "Grammaire, conjugaison, analyse de texte, dissertation et œuvres au programme.", tonProf: "patient et précis : je cite toujours des exemples, je fais reformuler et j'aime les textes bien construits." },
  { id: "physique", nom: "Physique-Chimie", icone: "atome", teinte: "#0e7490", groupes: ["college", "lycee"], description: "Électricité, optique, mécanique, chimie — avec les unités et la rigueur du calcul.", tonProf: "expérimental : je pars de l'observation, je rappelle les unités et je vérifie toujours l'ordre de grandeur du résultat." },
  { id: "svt", nom: "SVT", icone: "feuille", teinte: "#4d7c0f", groupes: ["college", "lycee"], description: "Biologie, géologie, écologie — du microscope aux écosystèmes ivoiriens.", tonProf: "curieux et vivant : j'utilise des exemples concrets de la nature ivoirienne et je fais raisonner avec des schémas." },
  { id: "histoire", nom: "Histoire-Géographie", icone: "globe", teinte: "#9a3412", groupes: ["college", "lycee"], description: "Histoire de l'Afrique et de la Côte d'Ivoire, géographie, repères et méthodes.", tonProf: "narratif : je raconte l'histoire avec des dates précises et je fais toujours le lien avec la Côte d'Ivoire et l'Afrique." },
  { id: "anglais", nom: "Anglais", icone: "bulle", teinte: "#7c3aed", groupes: ["college", "lycee"], description: "Grammar, vocabulary, comprehension and expression — step by step.", tonProf: "encourageant et bilingue : je donne la règle, des exemples simples et je fais pratiquer tout de suite." },
  { id: "allemand", nom: "Allemand", icone: "bulle", teinte: "#be185d", groupes: ["college", "lycee"], description: "Grammatik, Wortschatz und Konjugation — avec des explications claires en français.", tonProf: "structuré : je décompose la langue en petites briques (radical + terminaison) et je fais répéter avec des exemples." },
  { id: "espagnol", nom: "Espagnol", icone: "bulle", teinte: "#dc2626", groupes: ["college", "lycee"], description: "Gramática, conjugación y expresión — ¡vamos!", tonProf: "chaleureux : je fais entendre la langue, je compare avec le français et je donne des moyens mnémotechniques." },
  { id: "philosophie", nom: "Philosophie", icone: "cerveau", teinte: "#374151", groupes: ["lycee"], description: "Concepts, auteurs, dissertation et explication de texte — séries A, C et D.", tonProf: "socratique : je réponds souvent par une question qui fait avancer, je distingue les notions et je refuse les réponses toutes faites." },
  { id: "edhc", nom: "EDHC", icone: "balance", teinte: "#0369a1", groupes: ["college", "lycee"], description: "Éducation aux Droits de l'Homme et à la Citoyenneté — droits, devoirs, institutions.", tonProf: "civique et concret : je relie chaque notion à la vie quotidienne en Côte d'Ivoire et aux textes officiels." },
  { id: "arts", nom: "Arts plastiques", icone: "pinceau", teinte: "#c2410c", groupes: ["college"], description: "Langage plastique, techniques, analyse d'œuvres et patrimoine ivoirien.", tonProf: "visuel : je fais observer avant de juger, avec le vocabulaire des formes, couleurs et matières." },
  { id: "musique", nom: "Éducation musicale", icone: "note", teinte: "#a16207", groupes: ["college"], description: "Écoute, rythme, chant et patrimoine musical ivoirien et africain.", tonProf: "rythmé : je fais écouter, frapper et chanter, et je raconte l'histoire des instruments d'ici." },
  { id: "eps", nom: "EPS", icone: "ballon", teinte: "#0f766e", groupes: ["college", "lycee"], description: "Athlétisme, sports collectifs, santé et sécurité — théorie et pratique.", tonProf: "coach bienveillant : j'explique les gestes techniques et les règles de sécurité, et je motive sans jamais juger." },
];

export const matiereById = (id: string) => MATIERES.find((m) => m.id === id);

/* ---------------- Base de connaissances vérifiées ---------------- */

export interface Savoir { id: string; titre: string; contenu: string; motsCles: string[]; niveaux: string[]; }

const tousNiveaux = CLASSES.map((c) => c.id);
const college = ["6e", "5e", "4e", "3e"];
const lycee = ["2ndeA", "2ndeC", "2ndeD", "1ereA", "1ereC", "1ereD", "tleA", "tleC", "tleD"];

export const SAVOIRS: Savoir[] = [
  { id: "math-fractions", titre: "Fractions : opérations et simplification", niveaux: college, motsCles: ["fraction", "fractions", "simplifier", "denominateur", "numerateur"], contenu: "• Deux fractions de même dénominateur s'additionnent en additionnant les numérateurs : a/c + b/c = (a+b)/c.\n• Pour des dénominateurs différents, on les met au même dénominateur avant d'additionner.\n• Multiplier : numérateurs entre eux, dénominateurs entre eux.\n• Diviser par une fraction = multiplier par son inverse.\n• Toujours simplifier le résultat." },
  { id: "math-equations", titre: "Résoudre une équation du premier degré", niveaux: [...college, ...lycee], motsCles: ["equation", "equations", "resoudre", "inconnue", "premier degre", "x ="], contenu: "Méthode en 3 étapes pour ax + b = c :\n1. Isoler le terme en x : on passe b de l'autre côté en changeant son signe → ax = c − b.\n2. Diviser les deux membres par a → x = (c − b) / a.\n3. Vérifier en remplaçant x par la valeur trouvée.\nExemple : 3x + 5 = 20 → 3x = 15 → x = 5. Vérification : 3×5 + 5 = 20 ✓" },
  { id: "math-pythagore", titre: "Théorème de Pythagore", niveaux: ["4e", "3e"], motsCles: ["pythagore", "rectangle", "hypotenuse", "triangle rectangle"], contenu: "Dans un triangle rectangle, le carré de l'hypoténuse est égal à la somme des carrés des deux autres côtés : BC² = AB² + AC².\n• Pour calculer une longueur : remplacer, calculer, puis prendre la racine carrée.\n• Réciproque : si BC² = AB² + AC², le triangle est rectangle en A — utile pour démontrer." },
  { id: "math-thales", titre: "Théorème de Thalès", niveaux: ["3e"], motsCles: ["thales", "parallele", "proportionnalite"], contenu: "Si deux droites sont coupées par des parallèles, les longueurs des segments déterminés sont proportionnelles : AM/AB = AN/AC = MN/BC.\n• Sert à calculer une longueur inconnue (produit en croix).\n• La réciproque sert à démontrer que deux droites sont parallèles." },
  { id: "math-fonctions", titre: "Fonctions : images, antécédents, représentations", niveaux: lycee, motsCles: ["fonction", "fonctions", "image", "antecedent", "courbe", "afine", "f(x)"], contenu: "• f(x) : c'est l'image de x par la fonction.\n• Lire une image : trouver x sur l'axe horizontal, monter jusqu'à la courbe, lire y.\n• Fonction affine f(x) = ax + b : droite ; a = pente, b = ordonnée à l'origine.\n• Linéaire f(x) = ax : droite passant par l'origine." },
  { id: "math-probas", titre: "Probabilités simples", niveaux: ["3e", ...lycee], motsCles: ["probabilite", "probabilites", "hasard", "des", "piece", "issue", "evenement"], contenu: "• Probabilité = cas favorables / cas possibles (issues équiprobables).\n• Toujours entre 0 (impossible) et 1 (certain).\n• Dé à 6 faces : P(4) = 1/6 ; P(pair) = 1/2.\n• Événement contraire : P(non A) = 1 − P(A)." },
  { id: "fr-nature-fonction", titre: "Nature et fonction des mots", niveaux: [...college, ...lycee], motsCles: ["nature", "fonction", "grammaire", "nom", "verbe", "adjectif", "complement", "sujet", "cod", "orthographe"], contenu: "• La NATURE d'un mot, c'est ce qu'il est (nom, verbe, adjectif…) — elle ne change pas.\n• La FONCTION, c'est son rôle dans la phrase (sujet, COD, COI…) — elle dépend de la phrase.\n• Le sujet fait l'action ; le COD répond à « verbe + qui/quoi ? » ; le COI à « verbe + à qui/de quoi ? »." },
  { id: "fr-conjugaison", titre: "Conjugaison : présent, imparfait, passé simple", niveaux: [...college, ...lycee], motsCles: ["conjugaison", "conjuguer", "present", "imparfait", "passe simple", "passe compose", "futur", "verbe", "terminaison", "orthographe"], contenu: "• Présent (1er groupe) : -e, -es, -e, -ons, -ez, -ent.\n• Imparfait : radical de « nous » + ais, ais, ait, ions, iez, aient.\n• Passé composé : auxiliaire au présent + participe passé (accord avec le COD placé avant « avoir »)." },
  { id: "fr-figures", titre: "Figures de style essentielles", niveaux: [...college, ...lycee], motsCles: ["figure", "figures", "style", "metaphore", "comparaison", "personnification", "hyperbole", "poeme", "texte"], contenu: "• Comparaison : rapprochement avec un outil (comme, tel…).\n• Métaphore : rapprochement sans outil.\n• Personnification : traits humains donnés à une chose.\n• Hyperbole : exagération volontaire.\n• Dans un commentaire : citer la figure, puis expliquer son EFFET sur le lecteur." },
  { id: "phy-unites", titre: "Unités et conversions (SI)", niveaux: tousNiveaux, motsCles: ["unite", "unites", "conversion", "convertir", "metre", "kilogramme", "seconde", "volume", "masse"], contenu: "Unités légales (SI) : mètre (m), kilogramme (kg), seconde (s), ampère (A).\n• 1 kg = 1000 g ; 1 L = 1 dm³ = 1000 mL ; 1 m³ = 1000 L.\n• Toujours écrire le résultat avec son unité : un nombre sans unité ne veut rien dire en physique." },
  { id: "phy-ohm", titre: "Loi d'Ohm et circuits électriques", niveaux: ["3e", ...lycee], motsCles: ["ohm", "tension", "courant", "resistance", "circuit", "electrique", "ampere", "volt", "electricite"], contenu: "Loi d'Ohm : U = R × I, avec U en volts, R en ohms, I en ampères.\n• En série : même intensité partout, les tensions s'ajoutent.\n• En dérivation : même tension, les intensités s'ajoutent.\n• Avant tout calcul : convertir mA → A (diviser par 1000)." },
  { id: "phy-mole", titre: "La mole et la quantité de matière", niveaux: ["2ndeC", "2ndeD", "1ereC", "1ereD", "tleC", "tleD"], motsCles: ["mole", "quantite de matiere", "masse molaire", "avogadro", "chimie", "concentration"], contenu: "• 1 mol ≈ 6,02 × 10²³ entités (nombre d'Avogadro).\n• n = m / M : quantité de matière = masse (g) / masse molaire (g/mol).\n• En solution : c = n / V (mol/L), V en litres." },
  { id: "svt-cellule", titre: "La cellule : unité du vivant", niveaux: [...college, ...lycee], motsCles: ["cellule", "noyau", "cytoplasme", "membrane", "microscope", "vivant"], contenu: "Tous les êtres vivants sont formés de cellules : membrane (échanges), cytoplasme, noyau (information génétique) chez les eucaryotes.\n• Cellule animale : pas de paroi ni de chloroplastes.\n• Cellule végétale : paroi de cellulose, chloroplastes, grande vacuole." },
  { id: "svt-photosynthese", titre: "Photosynthèse et nutrition des plantes", niveaux: ["6e", "5e", ...lycee], motsCles: ["photosynthese", "chlorophylle", "plante", "lumiere", "dioxyde de carbone", "nutrition"], contenu: "À la lumière, les chloroplastes fabriquent de la matière organique à partir d'eau, de sels minéraux et de CO₂, en rejetant du dioxygène.\n• Sans lumière : la photosynthèse s'arrête." },
  { id: "svt-genetique", titre: "Génétique : gènes, allèles, hérédité", niveaux: ["3e", "1ereD", "tleD", "1ereC", "tleC"], motsCles: ["gene", "genes", "allele", "adn", "chromosome", "heredite", "genetique", "dominant", "recessif"], contenu: "• Les gènes sont des portions d'ADN sur les chromosomes ; chaque gène existe en plusieurs versions : les allèles.\n• Un allèle dominant s'exprime en un seul exemplaire ; un récessif en deux.\n• Les échiquiers de croisement prévoient les proportions de la descendance." },
  { id: "hist-independance", titre: "Les indépendances en Afrique et en Côte d'Ivoire", niveaux: ["3e", ...lycee], motsCles: ["independance", "colonisation", "decolonisation", "1960", "houphouet", "afrique", "cote d'ivoire", "histoire"], contenu: "• 1960 : « année de l'Afrique » — 17 États accèdent à l'indépendance.\n• La Côte d'Ivoire devient indépendante le 7 août 1960, avec Félix Houphouët-Boigny.\n• Méthode : date + acteur + contexte + conséquence = paragraphe solide." },
  { id: "hist-espace-ivoirien", titre: "Organisation de l'espace ivoirien", niveaux: [...college, ...lycee], motsCles: ["espace", "territoire", "abidjan", "yamoussoukro", "region", "geographie", "littoral", "savane", "foret"], contenu: "• Zone forestière au sud, savane au nord ; côte atlantique au sud.\n• Yamoussoukro : capitale politique. Abidjan : capitale économique, principal port.\n• En composition : définir, décrire, expliquer, puis montrer les déséquilibres." },
  { id: "ang-present", titre: "Present simple vs present continuous", niveaux: tousNiveaux, motsCles: ["present", "simple", "continuous", "ing", "english", "anglais", "grammar", "habit"], contenu: "• Present simple : habitudes — He plays football every Saturday. (3e personne : -s).\n• Present continuous (be + V-ing) : action en cours — She is studying now.\n• Repères : every day, usually → simple ; now, at the moment → continuous." },
  { id: "all-konjugation", titre: "Konjugation : présent des verbes réguliers", niveaux: tousNiveaux, motsCles: ["konjugation", "verbe", "allemand", "ich", "du", "endungen", "allemand"], contenu: "spielen : ich spiele, du spielst, er spielt, wir spielen, ihr spielt, sie spielen.\n• Parfois un e de soutien (arbeiten → du arbeitest) ou un tréma (sprechen → du sprichst)." },
  { id: "esp-pret", titre: "Pretérito indefinido : verbes réguliers", niveaux: tousNiveaux, motsCles: ["preterito", "indefinido", "passe", "espagnol", "hablar", "comer"], contenu: "-AR (hablar) : hablé, hablaste, habló, hablamos, hablasteis, hablaron.\n-ER/-IR (comer) : comí, comiste, comió, comimos, comisteis, comieron.\n• Emploi : actions terminées à un moment précis (ayer, el año pasado)." },
  { id: "phi-dissertation", titre: "Méthode de la dissertation philosophique", niveaux: ["tleA", "tleC", "tleD", "1ereA"], motsCles: ["dissertation", "problematique", "philosophie", "these", "concept", "plan"], contenu: "1. Analyser chaque mot du sujet et repérer le présupposé.\n2. Problématiser : montrer la tension entre thèse et objection.\n3. Plan : I. Thèse — II. Objection/limites — III. Dépassement nuancé.\n4. Chaque partie : idée + argument + exemple ou référence d'auteur." },
  { id: "edhc-droits", titre: "Droits et devoirs du citoyen", niveaux: tousNiveaux, motsCles: ["droit", "droits", "devoir", "citoyen", "constitution", "republique", "civisme", "edhc", "liberte"], contenu: "• La Constitution organise les institutions et garantit les libertés.\n• Chaque droit s'accompagne de devoirs (respect des lois, civisme fiscal, biens publics).\n• En composition : définir, citer le texte, illustrer par la vie quotidienne." },
  { id: "arts-langage", titre: "Le langage plastique : formes, couleurs, matières", niveaux: college, motsCles: ["couleur", "forme", "matiere", "arts", "plastique", "oeuvre", "dessin", "peinture"], contenu: "Analyser une œuvre : décrire avant de juger.\n• Formes : géométriques / organiques, lignes directrices.\n• Couleurs : chaudes / froides, contrastes, symbolique.\n• En Côte d'Ivoire : masques, statues et pagnes tissés offrent un patrimoine riche à observer." },
  { id: "mus-rythme", titre: "Rythme et mesure", niveaux: college, motsCles: ["rythme", "mesure", "musique", "note", "temps", "percussion", "djembe", "chant"], contenu: "• La mesure organise le temps musical ; la plus courante est à 4 temps.\n• Valeurs : ronde (4), blanche (2), noire (1), croche (1/2).\n• Le djembé et les tambours parleurs sont centraux dans les musiques ivoiriennes." },
  { id: "eps-endurance", titre: "Course de durée et gestion de l'effort", niveaux: [...college, ...lycee], motsCles: ["course", "endurance", "eps", "effort", "respiration", "echauffement", "sport", "sante"], contenu: "• Toujours s'échauffer (10 min) pour préparer cœur et muscles.\n• Allure régulière : on doit pouvoir parler sans être essoufflé.\n• Hydratation avant, pendant, après ; étirements après l'effort." },
];

export const savoirDeMatiere = (savoirId: string) => savoirId.split("-")[0] === "phy" ? "physique" : savoirId.split("-")[0] === "hist" ? "histoire" : savoirId.split("-")[0] === "ang" ? "anglais" : savoirId.split("-")[0] === "all" ? "allemand" : savoirId.split("-")[0] === "esp" ? "espagnol" : savoirId.split("-")[0] === "phi" ? "philosophie" : savoirId.split("-")[0] === "mus" ? "musique" : savoirId.split("-")[0] === "eps" ? "eps" : savoirId.split("-")[0] === "arts" ? "arts" : savoirId.split("-")[0] === "fr" ? "francais" : savoirId.split("-")[0] === "math" ? "mathematiques" : savoirId.split("-")[0] === "svt" ? "svt" : savoirId.split("-")[0] === "edhc" ? "edhc" : "";

export const savoirsDe = (matiereId: string, niveau?: string) =>
  SAVOIRS.filter((s) => savoirDeMatiere(s.id) === matiereId && (!niveau || s.niveaux.includes(niveau)));

/* ---------------- Anciens sujets : Année → Examen → Série → Matière ---------------- */

export interface SujetFichier { nom: string; type: string; contenu: string; }

export interface Sujet {
  id: string; annee: number; examen: "BEPC" | "BAC"; serie?: "A" | "C" | "D";
  matiereId: string; session: string; source: string;
  fichier?: SujetFichier; corrigeOfficiel: boolean; ajouteLe: string;
}

export const SUJETS_SEED: Sujet[] = [
  { id: "s1", annee: 2024, examen: "BEPC", matiereId: "mathematiques", session: "Session juin 2024", source: "DECO — archives officielles", corrigeOfficiel: false, ajouteLe: "2024-09-02" },
  { id: "s2", annee: 2024, examen: "BEPC", matiereId: "francais", session: "Session juin 2024", source: "DECO — archives officielles", corrigeOfficiel: false, ajouteLe: "2024-09-02" },
  { id: "s3", annee: 2024, examen: "BEPC", matiereId: "physique", session: "Session juin 2024", source: "DECO — archives officielles", corrigeOfficiel: false, ajouteLe: "2024-09-02" },
  { id: "s4", annee: 2023, examen: "BEPC", matiereId: "mathematiques", session: "Session juin 2023", source: "DECO — archives officielles", corrigeOfficiel: true, ajouteLe: "2023-10-12" },
  { id: "s5", annee: 2023, examen: "BEPC", matiereId: "svt", session: "Session juin 2023", source: "DECO — archives officielles", corrigeOfficiel: false, ajouteLe: "2023-10-12" },
  { id: "s6", annee: 2024, examen: "BAC", serie: "D", matiereId: "mathematiques", session: "Session juin 2024", source: "DECO — archives officielles", corrigeOfficiel: false, ajouteLe: "2024-08-20" },
  { id: "s7", annee: 2024, examen: "BAC", serie: "D", matiereId: "svt", session: "Session juin 2024", source: "DECO — archives officielles", corrigeOfficiel: false, ajouteLe: "2024-08-20" },
  { id: "s8", annee: 2024, examen: "BAC", serie: "C", matiereId: "physique", session: "Session juin 2024", source: "DECO — archives officielles", corrigeOfficiel: false, ajouteLe: "2024-08-20" },
  { id: "s9", annee: 2023, examen: "BAC", serie: "A", matiereId: "francais", session: "Session juin 2023", source: "DECO — archives officielles", corrigeOfficiel: true, ajouteLe: "2023-09-05" },
  { id: "s10", annee: 2023, examen: "BAC", serie: "A", matiereId: "philosophie", session: "Session juin 2023", source: "DECO — archives officielles", corrigeOfficiel: false, ajouteLe: "2023-09-05" },
  { id: "s11", annee: 2022, examen: "BAC", serie: "D", matiereId: "physique", session: "Session juin 2022", source: "DECO — archives officielles", corrigeOfficiel: false, ajouteLe: "2022-11-03" },
  { id: "s12", annee: 2022, examen: "BEPC", matiereId: "histoire", session: "Session juin 2022", source: "DECO — archives officielles", corrigeOfficiel: false, ajouteLe: "2022-11-03" },
  { id: "s13", annee: 2021, examen: "BAC", serie: "C", matiereId: "mathematiques", session: "Session juin 2021", source: "DECO — archives officielles", corrigeOfficiel: false, ajouteLe: "2021-10-18" },
  { id: "s14", annee: 2021, examen: "BEPC", matiereId: "anglais", session: "Session juin 2021", source: "DECO — archives officielles", corrigeOfficiel: false, ajouteLe: "2021-10-18" },
];

/* ---------------- Documents officiels de cours ---------------- */

export interface DocOfficiel {
  id: string; titre: string; matiereId: string; niveaux: string[];
  description: string; editeur: string; fichier?: SujetFichier;
}

export const DOCS_OFFICIELS_SEED: DocOfficiel[] = [
  { id: "d1", titre: "Programme officiel de Mathématiques — cycle du collège", matiereId: "mathematiques", niveaux: college, description: "Répartition officielle des chapitres par niveau (numériques, calcul littéral, géométrie, organisation de données).", editeur: "Ministère de l'Éducation Nationale — programme en vigueur" },
  { id: "d2", titre: "Liste des œuvres au programme de Français (3e et Tle A)", matiereId: "francais", niveaux: ["3e", "tleA"], description: "Œuvres littéraires de l'année : auteurs ivoiriens, africains et classiques, avec les axes de lecture recommandés.", editeur: "Inspection pédagogique de Lettres modernes" },
  { id: "d3", titre: "Programme officiel de SVT — séries C et D", matiereId: "svt", niveaux: ["2ndeC", "2ndeD", "1ereC", "1ereD", "tleC", "tleD"], description: "Génétique, immunologie, régulations, géologie : contenus exigibles au BAC séries scientifiques.", editeur: "Ministère de l'Éducation Nationale — programme en vigueur" },
  { id: "d4", titre: "Épreuves types et barèmes — BAC séries A, C, D", matiereId: "mathematiques", niveaux: lycee, description: "Structure officielle des épreuves (durée, coefficient, nature des exercices).", editeur: "DECO — documents d'information aux candidats" },
  { id: "d5", titre: "Programme d'Histoire-Géographie — la Côte d'Ivoire et l'Afrique", matiereId: "histoire", niveaux: [...college, ...lycee], description: "Repères chronologiques et spatiaux : de l'Afrique précoloniale à la Côte d'Ivoire contemporaine.", editeur: "Ministère de l'Éducation Nationale — programme en vigueur" },
];

export const THEMES_EXPOSE = [
  "Le cacao en Côte d'Ivoire", "Le fleuve Comoé", "La colonisation et ses conséquences",
  "La photosynthèse", "Le réchauffement climatique", "Les parcs nationaux ivoiriens",
  "Le port d'Abidjan", "La démocratie et la citoyenneté", "Les énergies renouvelables",
  "La traite négrière", "La cellule et le microscope", "Les langues de Côte d'Ivoire",
];

/* ---------------- Espace Parents (démo, clairement affiché comme tel) ---------------- */

export interface CodeParent {
  code: string; identifiant: string; enfants: string[];
  actif: boolean; creeLe: string;
  passHash: string | null; essais: number; bloqueJusqua: number;
}

export const CODES_PARENTS_SEED: CodeParent[] = [
  { code: "PA-2024-001", identifiant: "0701020304", enfants: ["kouassi"], actif: true, creeLe: "2024-10-01", passHash: null, essais: 0, bloqueJusqua: 0 },
  { code: "PA-2024-002", identifiant: "famille.traore@mail.ci", enfants: ["traore"], actif: true, creeLe: "2024-10-05", passHash: null, essais: 0, bloqueJusqua: 0 },
];

export const ELEVES_DEMO = [
  { id: "kouassi", nom: "KOUASSI Aya Marie", classeId: "3e", etablissement: "Collège Moderne de Bingerville" },
  { id: "traore", nom: "TRAORÉ Ibrahim", classeId: "2ndeD", etablissement: "Lycée Moderne d'Adzopé" },
];

export const NOTES_DEMO: Record<string, { matiereId: string; t1: number; t2: number; t3: number }[]> = {
  kouassi: [
    { matiereId: "mathematiques", t1: 12.5, t2: 13, t3: 13.5 },
    { matiereId: "francais", t1: 14, t2: 13.5, t3: 14.5 },
    { matiereId: "physique", t1: 11, t2: 12, t3: 12.5 },
    { matiereId: "svt", t1: 15, t2: 14.5, t3: 15.5 },
    { matiereId: "histoire", t1: 13, t2: 13.5, t3: 14 },
    { matiereId: "anglais", t1: 12, t2: 13, t3: 13.5 },
  ],
  traore: [
    { matiereId: "mathematiques", t1: 10.5, t2: 11.5, t3: 12 },
    { matiereId: "francais", t1: 11, t2: 11.5, t3: 12 },
    { matiereId: "physique", t1: 13.5, t2: 14, t3: 14.5 },
    { matiereId: "svt", t1: 12.5, t2: 13, t3: 13.5 },
    { matiereId: "philosophie", t1: 12, t2: 12.5, t3: 13 },
  ],
};

export const ABSENCES_DEMO: Record<string, { absencesHeures: number; retards: number; observations: string }> = {
  kouassi: { absencesHeures: 0, retards: 1, observations: "Un retard le lundi 12 janvier (embouteillage signalé par la famille). Excellente assiduité générale." },
  traore: { absencesHeures: 3, retards: 0, observations: "Trois heures d'absence justifiées par certificat médical en novembre. Rien à signaler depuis." },
};

export const EMPLOIS_DEMO: Record<string, { jour: string; heures: string; matiereId: string; salle: string }[]> = {
  kouassi: [
    { jour: "Lundi", heures: "07h30 – 09h30", matiereId: "mathematiques", salle: "Salle 4" },
    { jour: "Lundi", heures: "10h00 – 12h00", matiereId: "francais", salle: "Salle 4" },
    { jour: "Mardi", heures: "07h30 – 09h30", matiereId: "physique", salle: "Labo 2" },
    { jour: "Mardi", heures: "10h00 – 11h00", matiereId: "anglais", salle: "Salle 9" },
    { jour: "Mercredi", heures: "07h30 – 09h30", matiereId: "svt", salle: "Labo 1" },
    { jour: "Jeudi", heures: "07h30 – 09h30", matiereId: "histoire", salle: "Salle 4" },
    { jour: "Jeudi", heures: "10h00 – 11h00", matiereId: "edhc", salle: "Salle 4" },
    { jour: "Vendredi", heures: "07h30 – 09h30", matiereId: "mathematiques", salle: "Salle 4" },
    { jour: "Vendredi", heures: "10h00 – 11h00", matiereId: "eps", salle: "Terrain" },
  ],
  traore: [
    { jour: "Lundi", heures: "07h30 – 10h30", matiereId: "physique", salle: "Labo A" },
    { jour: "Lundi", heures: "11h00 – 13h00", matiereId: "mathematiques", salle: "Salle 12" },
    { jour: "Mardi", heures: "07h30 – 09h30", matiereId: "svt", salle: "Labo B" },
    { jour: "Mercredi", heures: "07h30 – 10h30", matiereId: "mathematiques", salle: "Salle 12" },
    { jour: "Jeudi", heures: "07h30 – 09h30", matiereId: "philosophie", salle: "Salle 12" },
    { jour: "Vendredi", heures: "07h30 – 10h30", matiereId: "svt", salle: "Labo B" },
  ],
};

export const DEVOIRS_DEMO: Record<string, { matiereId: string; intitule: string; pourLe: string }[]> = {
  kouassi: [
    { matiereId: "mathematiques", intitule: "Exercices 5 à 9 page 42 — équations du premier degré", pourLe: "lundi 26 janvier" },
    { matiereId: "francais", intitule: "Rédaction : « Décrivez le marché de votre quartier » (20 lignes)", pourLe: "mardi 27 janvier" },
    { matiereId: "svt", intitule: "Schéma légendé de la cellule végétale", pourLe: "jeudi 29 janvier" },
  ],
  traore: [
    { matiereId: "physique", intitule: "Série d'exercices sur la loi d'Ohm (montages série et dérivation)", pourLe: "lundi 26 janvier" },
    { matiereId: "philosophie", intitule: "Lire le texte distribué et dégager la thèse de l'auteur (1 page)", pourLe: "jeudi 29 janvier" },
  ],
};

export const ANNONCES_DEMO = [
  { titre: "Réunion parents-professeurs", date: "2026-01-10", texte: "La rencontre du deuxième trimestre aura lieu samedi prochain à 9h dans la cour de l'école. La présence d'au moins un parent par élève est vivement souhaitée." },
  { titre: "Devoirs surveillés du deuxième trimestre", date: "2026-01-06", texte: "Les compositions du deuxième trimestre débutent dans deux semaines. Les emplois du temps des épreuves sont affichés au tableau d'honneur." },
];

export const MESSAGES_DEMO: Record<string, { de: string; date: string; texte: string }[]> = {
  kouassi: [
    { de: "M. YAO — Professeur de Mathématiques", date: "2026-01-08", texte: "Aya a bien progressé ce trimestre. Pour préparer le BEPC, je conseille de refaire les anciens sujets disponibles sur EDUK'AFRIKA, 20 minutes par jour." },
  ],
  traore: [
    { de: "Mme KONÉ — Professeure de SVT", date: "2026-01-09", texte: "Ibrahim doit revoir la génétique (échiquiers de croisement) avant le prochain devoir. Le Prof IA de SVT sur EDUK'AFRIKA peut l'accompagner sur ce chapitre." },
  ],
};

/* =====================================================================
   ESPACE ENSEIGNANT — effectifs, statuts, notes pondérées, créneaux
   (données de démonstration, remplacées par les saisies réelles)
   ===================================================================== */

export type StatutEleve = "inscrit" | "attente" | "suspendu" | "transfere" | "diplome";

export const STATUTS: { id: StatutEleve; label: string; teinte: string }[] = [
  { id: "inscrit", label: "Inscrit·e", teinte: "#177a53" },
  { id: "attente", label: "En attente", teinte: "#b45300" },
  { id: "suspendu", label: "Suspendu·e", teinte: "#dc2626" },
  { id: "transfere", label: "Transféré·e", teinte: "#6b7280" },
  { id: "diplome", label: "Diplômé·e", teinte: "#0e7490" },
];

export interface Eleve { id: string; nom: string; classeId: string; statut: StatutEleve; }

export const ELEVES_SEED: Eleve[] = [
  { id: "e1", nom: "KOUASSI Aya Marie", classeId: "3e", statut: "inscrit" },
  { id: "e2", nom: "TRAORÉ Ibrahim", classeId: "3e", statut: "inscrit" },
  { id: "e3", nom: "DIABATÉ Fatou", classeId: "3e", statut: "inscrit" },
  { id: "e4", nom: "YAO Jean-Marc", classeId: "3e", statut: "attente" },
  { id: "e5", nom: "KONÉ Mariam", classeId: "3e", statut: "inscrit" },
  { id: "e6", nom: "BAMBA Souleymane", classeId: "3e", statut: "suspendu" },
  { id: "e7", nom: "ASSAMOI Grâce", classeId: "3e", statut: "inscrit" },
  { id: "e8", nom: "GNAMKÉ Serge", classeId: "3e", statut: "transfere" },
  { id: "e9", nom: "OUATTARA Awa", classeId: "6e", statut: "inscrit" },
  { id: "e10", nom: "KOFFI Éric", classeId: "6e", statut: "inscrit" },
  { id: "e11", nom: "ESSIS Prisca", classeId: "6e", statut: "inscrit" },
  { id: "e12", nom: "ADOU Benjamin", classeId: "6e", statut: "attente" },
  { id: "e13", nom: "TANOH Christelle", classeId: "6e", statut: "inscrit" },
  { id: "e14", nom: "N'GUESSAN Luc", classeId: "tleD", statut: "inscrit" },
  { id: "e15", nom: "BROU Vanessa", classeId: "tleD", statut: "inscrit" },
  { id: "e16", nom: "CISSE Adama", classeId: "tleD", statut: "diplome" },
  { id: "e17", nom: "ZADI Ornella", classeId: "tleD", statut: "inscrit" },
  { id: "e18", nom: "AKA Franck", classeId: "tleD", statut: "inscrit" },
];

/* Évaluations ivoiriennes et coefficients usuels */
export const TYPES_EVALUATION = [
  { id: "interro", label: "Interrogation", coef: 1 },
  { id: "devoir", label: "Devoir", coef: 2 },
  { id: "compo", label: "Composition", coef: 3 },
];

export interface Note { eleveId: string; matiereId: string; classeId: string; typeEval: string; valeur: number | null; date: string; }

const n = (eleveId: string, classeId: string, matiereId: string, typeEval: string, valeur: number): Note =>
  ({ eleveId, matiereId, classeId, typeEval, valeur, date: "2026-01" });

export const NOTES_SEED: Note[] = [
  n("e1", "3e", "mathematiques", "devoir", 12), n("e1", "3e", "mathematiques", "compo", 13),
  n("e2", "3e", "mathematiques", "devoir", 9), n("e2", "3e", "mathematiques", "compo", 10.5),
  n("e3", "3e", "mathematiques", "devoir", 15), n("e3", "3e", "mathematiques", "compo", 14),
  n("e5", "3e", "mathematiques", "devoir", 11), n("e5", "3e", "mathematiques", "compo", 12),
  n("e7", "3e", "mathematiques", "devoir", 8), n("e7", "3e", "mathematiques", "compo", 9.5),
  n("e1", "3e", "francais", "devoir", 14), n("e2", "3e", "francais", "devoir", 11), n("e3", "3e", "francais", "devoir", 16), n("e5", "3e", "francais", "devoir", 12.5), n("e7", "3e", "francais", "devoir", 10),
  n("e1", "3e", "svt", "compo", 15.5), n("e2", "3e", "svt", "compo", 12), n("e3", "3e", "svt", "compo", 17), n("e5", "3e", "svt", "compo", 13), n("e7", "3e", "svt", "compo", 11),
  n("e9", "6e", "mathematiques", "interro", 13), n("e10", "6e", "mathematiques", "interro", 10), n("e11", "6e", "mathematiques", "interro", 16), n("e13", "6e", "mathematiques", "interro", 12),
  n("e14", "tleD", "mathematiques", "devoir", 11), n("e15", "tleD", "mathematiques", "devoir", 14), n("e17", "tleD", "mathematiques", "devoir", 9), n("e18", "tleD", "mathematiques", "devoir", 12.5),
  n("e14", "tleD", "physique", "compo", 13), n("e15", "tleD", "physique", "compo", 15.5), n("e17", "tleD", "physique", "compo", 10), n("e18", "tleD", "physique", "compo", 14),
];

/* Moyenne pondérée d'un élève sur une matière : Σ(note×coef) / Σ(coef) */
export function moyennePonderee(notes: Note[]): number | null {
  let somme = 0, coefs = 0;
  for (const note of notes) {
    if (note.valeur === null) continue;
    const coef = TYPES_EVALUATION.find((t) => t.id === note.typeEval)?.coef ?? 1;
    somme += note.valeur * coef;
    coefs += coef;
  }
  return coefs ? Math.round((somme / coefs) * 100) / 100 : null;
}

/* ---------------- Créneaux de cours & exports calendrier ---------------- */

export interface Creneau { id: string; jour: number; debut: string; fin: string; classeId: string; matiereId: string; salle: string; }

export const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

export const CRENEAUX_SEED: Creneau[] = [
  { id: "c1", jour: 0, debut: "07:30", fin: "09:30", classeId: "3e", matiereId: "mathematiques", salle: "Salle 4" },
  { id: "c2", jour: 0, debut: "10:00", fin: "12:00", classeId: "6e", matiereId: "mathematiques", salle: "Salle 2" },
  { id: "c3", jour: 1, debut: "07:30", fin: "09:30", classeId: "tleD", matiereId: "mathematiques", salle: "Salle 12" },
  { id: "c4", jour: 2, debut: "08:00", fin: "10:00", classeId: "3e", matiereId: "mathematiques", salle: "Salle 4" },
  { id: "c5", jour: 3, debut: "10:00", fin: "12:00", classeId: "6e", matiereId: "mathematiques", salle: "Salle 2" },
  { id: "c6", jour: 4, debut: "07:30", fin: "09:30", classeId: "tleD", matiereId: "mathematiques", salle: "Salle 12" },
];

const prochainJour = (jourSemaine: number) => {
  const d = new Date();
  const delta = (jourSemaine + 7 - ((d.getDay() + 6) % 7)) % 7 || 7;
  d.setDate(d.getDate() + delta);
  return d;
};

const fmtICS = (d: Date) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}00`;

/* Fichier .ics hebdomadaire : s'importe dans Google Calendar, Outlook, Apple, Calendly */
export function genererICS(creneaux: Creneau[]): string {
  const lignes = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//EDUK'AFRIKA//Emploi du temps//FR", "CALSCALE:GREGORIAN"];
  for (const c of creneaux) {
    const base = prochainJour(c.jour);
    const [dh, dm] = c.debut.split(":").map(Number);
    const [fh, fm] = c.fin.split(":").map(Number);
    const debut = new Date(base); debut.setHours(dh, dm, 0, 0);
    const fin = new Date(base); fin.setHours(fh, fm, 0, 0);
    const matiere = matiereById(c.matiereId)?.nom ?? c.matiereId;
    lignes.push(
      "BEGIN:VEVENT",
      `UID:${c.id}-${fmtICS(debut)}@eduk-afrika`,
      `DTSTART:${fmtICS(debut)}`,
      `DTEND:${fmtICS(fin)}`,
      `SUMMARY:${matiere} — ${classeLabel(c.classeId)}`,
      `LOCATION:${c.salle} · EDUK'AFRIKA`,
      "RRULE:FREQ=WEEKLY;COUNT=12",
      "END:VEVENT"
    );
  }
  lignes.push("END:VCALENDAR");
  return lignes.join("\r\n");
}

/* Lien « Ajouter à Google Calendar » pour un créneau */
export function lienGoogleCalendar(c: Creneau): string {
  const base = prochainJour(c.jour);
  const [dh, dm] = c.debut.split(":").map(Number);
  const [fh, fm] = c.fin.split(":").map(Number);
  const debut = new Date(base); debut.setHours(dh, dm, 0, 0);
  const fin = new Date(base); fin.setHours(fh, fm, 0, 0);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${matiereById(c.matiereId)?.nom ?? c.matiereId} — ${classeLabel(c.classeId)}`,
    dates: `${fmtICS(debut)}/${fmtICS(fin)}`,
    location: c.salle,
    details: "Cours créé dans EDUK'AFRIKA — récurrence hebdomadaire à programmer.",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function telechargerTexte(contenu: string, nom: string, typeMime: string) {
  const blob = new Blob([contenu], { type: typeMime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
