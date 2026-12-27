import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "An unexpected error occurred.",
    };
  }

  componentDidCatch(error, info) {
    console.error("React ErrorBoundary caught an error:", error, info);
  }

  handleResetAndReload = () => {
    try {
      window.localStorage.removeItem("hamdail-language");
      window.localStorage.removeItem("hamdail-theme");
    } catch {
      // Ignore storage errors
    }
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-vh-100 d-flex align-items-center justify-content-center p-4"
          style={{ backgroundColor: "#0f172a", color: "#f8fafc" }}
        >
          <div
            className="card border border-light border-opacity-10 rounded-4 shadow-lg p-4 p-md-5 text-center"
            style={{ maxWidth: 460, backgroundColor: "#1e293b", color: "#f8fafc" }}
          >
            <h1 className="h4 fw-bold mb-2">Something went wrong</h1>
            <p className="small mb-3" style={{ color: "#cbd5e1" }}>
              We hit an unexpected display error. Resetting your preferences and reloading usually fixes it.
            </p>
            {this.state.errorMessage && (
              <div
                className="small rounded-3 p-2 mb-3 text-break"
                style={{ backgroundColor: "rgba(239, 68, 68, 0.15)", color: "#fca5a5" }}
              >
                {this.state.errorMessage}
              </div>
            )}
            <button
              type="button"
              className="btn btn-success fw-semibold px-4 py-2"
              onClick={this.handleResetAndReload}
            >
              Reset &amp; Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
