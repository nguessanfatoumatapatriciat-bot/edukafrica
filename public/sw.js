/* EDUK'AFRIKA — Service worker : consultation hors-ligne de l'app et des contenus déjà chargés */
const COQUILLE = "eduk-coquille-v1";
const DYNAMIQUE = "eduk-dynamique-v1";

/* Installation : mise en cache de la coquille (index + manifest + icône) */
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(COQUILLE).then((c) => c.addAll(["./", "./index.html", "./manifest.webmanifest", "./icon.svg"]).catch(() => {}))
  );
  self.skipWaiting();
});

/* Activation : purge des anciens caches */
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((cles) =>
      Promise.all(cles.filter((k) => k !== COQUILLE && k !== DYNAMIQUE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  /* Ressources du site : réseau d'abord, cache en repli (les cours/sujets déjà chargés restent lisibles hors-ligne) */
  if (url.origin === location.origin) {
    if (req.mode === "navigate") {
      e.respondWith(
        fetch(req)
          .then((res) => {
            const copie = res.clone();
            caches.open(COQUILLE).then((c) => c.put("./index.html", copie)).catch(() => {});
            return res;
          })
          .catch(() => caches.match("./index.html").then((r) => r || caches.match("./")))
      );
      return;
    }
    e.respondWith(
      caches.match(req).then(
        (enCache) =>
          enCache ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copie = res.clone();
              caches.open(DYNAMIQUE).then((c) => c.put(req, copie)).catch(() => {});
            }
            return res;
          })
      )
    );
    return;
  }

  /* Polices Google : cache d'abord pour un démarrage rapide avec peu de réseau */
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(
      caches.match(req).then(
        (enCache) =>
          enCache ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copie = res.clone();
              caches.open(DYNAMIQUE).then((c) => c.put(req, copie)).catch(() => {});
            }
            return res;
          })
      )
    );
  }
});
