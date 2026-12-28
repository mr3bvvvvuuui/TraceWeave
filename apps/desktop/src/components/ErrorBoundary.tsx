import React from "react";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || "An unexpected UI rendering error occurred.",
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            height: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            background: "var(--bg-canvas)",
            color: "var(--text-primary)",
          }}
        >
          <div className="panel" style={{ maxWidth: 500, width: "100%" }}>
            <div className="panel-header">
              <h2 className="panel-title">TraceWeave UI Error Boundary</h2>
              <span className="badge badge-danger">Render Exception</span>
            </div>
            <div className="panel-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <p className="text-secondary" style={{ margin: 0, fontSize: 12.5 }}>
                A React component failed to render. Your local sample files and backend storage were not modified.
              </p>
              <pre className="code-block">{this.state.message}</pre>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => this.setState({ hasError: false, message: "" })}
                >
                  Attempt Recovery
                </button>
                <button type="button" className="btn" onClick={() => window.location.reload()}>
                  Reload Shell
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
