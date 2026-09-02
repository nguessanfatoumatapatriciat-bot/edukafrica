import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App.tsx";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

/* PWA : enregistrement du service worker (cache coquille + contenus déjà chargés).
   Une fois la première visite faite, l'app et les pages consultées restent
   disponibles hors-ligne. */
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      /* Environnement sans SW : l'app reste 100 % fonctionnelle en ligne */
    });
  });
}
