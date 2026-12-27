import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/500.css";
import "@fontsource/montserrat/600.css";
import App from "./App.jsx";
import "./qadam.css";

createRoot(document.getElementById("app-mount")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Register root-scope Service Worker for offline shell, updates, and Web Push readiness
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((reg) => {
        reg.addEventListener("updatefound", () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              const t = document.getElementById("toast");
              if (t) {
                t.innerHTML =
                  '<span>New version available</span><button type="button" id="sw-refresh">Refresh</button>';
                t.hidden = false;
                const btn = document.getElementById("sw-refresh");
                if (btn) {
                  btn.onclick = () => {
                    worker.postMessage({ type: "SKIP_WAITING" });
                    window.location.reload();
                  };
                }
              }
            }
          });
        });
      })
      .catch(() => {});
  });
}
