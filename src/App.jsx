import { useEffect } from "react";

/**
 * Qadam Preview App Wrapper
 * Mounts the exact Qadam DOM shell and boots the preview engine once.
 * (StrictMode-safe via window.__qadamStarted guard.)
 */
export default function App() {
  useEffect(() => {
    if (window.__qadamStarted) return;
    window.__qadamStarted = true;
    import("./qadamEngine.js").then((mod) => {
      if (typeof mod.startQadam === "function") {
        mod.startQadam();
      }
    });
  }, []);

  return (
    <>
      <div id="bg" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      <svg
        width="0"
        height="0"
        style={{ position: "absolute" }}
        aria-hidden="true"
      >
        <defs id="fx" />
      </svg>
      <div id="root" />
      <div id="toast" role="status" hidden />
    </>
  );
}
