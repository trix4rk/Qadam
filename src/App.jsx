import React, { useEffect, useState } from "react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100dvh",
            display: "grid",
            placeItems: "center",
            padding: 24,
            fontFamily: "Montserrat, system-ui, sans-serif",
            background: "#e8eeeb",
            color: "#262e2a",
            textAlign: "center",
          }}
        >
          <div style={{ maxWidth: 420 }}>
            <h1 style={{ fontSize: 22, marginBottom: 8 }}>Something went wrong</h1>
            <p style={{ fontSize: 14, color: "#526059", marginBottom: 16 }}>
              Your saved data in this browser is safe. Reload to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                background: "#1f6349",
                color: "#fff",
                border: 0,
                borderRadius: 99,
                padding: "10px 22px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Reload Qadam
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * Qadam Preview App Wrapper
 * Mounts the exact Qadam DOM shell and boots the preview engine once.
 * (StrictMode-safe via window.__qadamStarted guard.)
 */
function QadamShell() {
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (window.__qadamStarted) return;
    window.__qadamStarted = true;
    import("./qadamEngine.js")
      .then((mod) => {
        if (typeof mod.startQadam === "function") {
          mod.startQadam();
        }
      })
      .catch(() => {
        window.__qadamStarted = false;
        setLoadFailed(true);
      });
  }, []);

  if (loadFailed) {
    return (
      <div
        style={{
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          fontFamily: "Montserrat, system-ui, sans-serif",
          background: "#e8eeeb",
          color: "#262e2a",
          textAlign: "center",
        }}
      >
        <div style={{ maxWidth: 420 }}>
          <h1 style={{ fontSize: 22, marginBottom: 8 }}>Could not load Qadam</h1>
          <p style={{ fontSize: 14, color: "#526059", marginBottom: 16 }}>
            Check your connection and try reloading.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              background: "#1f6349",
              color: "#fff",
              border: 0,
              borderRadius: 99,
              padding: "10px 22px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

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

export default function App() {
  return (
    <ErrorBoundary>
      <QadamShell />
    </ErrorBoundary>
  );
}
