import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { applyUiPreferencesToDom, loadUiPreferences } from "./lib/preferences";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/components.css";

// Apply persisted local UI theme/density before first React paint to avoid flicker.
applyUiPreferencesToDom(loadUiPreferences());

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
