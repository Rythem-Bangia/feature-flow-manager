import { Component } from "react";
import { C } from "../theme.js";

// Class-based error boundary because React still requires that.
// Renders a friendly fallback instead of a white screen if any component
// in the tree throws during render. The "Reload" button does a full page
// reload to recover.
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error("ErrorBoundary caught:", error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;

    const msg = this.state.error.message || String(this.state.error);
    return (
      <div style={{ background: C.bg, color: C.text, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "-apple-system, system-ui, sans-serif", padding: 24 }}>
        <div style={{ maxWidth: 460, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 24 }}>
          <div style={{ fontSize: 11, color: C.danger, fontWeight: 700, letterSpacing: "0.08em", marginBottom: 8 }}>UNEXPECTED ERROR</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>Something went wrong rendering this view.</div>
          <pre style={{ background: C.surfaceEl, border: `1px solid ${C.border}`, borderRadius: 6, padding: 10, fontSize: 11, color: C.muted, overflow: "auto", whiteSpace: "pre-wrap", marginBottom: 14 }}>{msg}</pre>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => this.setState({ error: null })} className="gh"
              style={{ flex: 1, padding: "8px", background: C.surfaceEl, border: `1px solid ${C.border}`, borderRadius: 8, color: C.text, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
              Try to recover
            </button>
            <button onClick={() => window.location.reload()}
              style={{ flex: 1, padding: "8px", background: C.accent, border: "none", borderRadius: 8, color: "#000", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
              Reload app
            </button>
          </div>
        </div>
      </div>
    );
  }
}
