import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./qadam.css";

createRoot(document.getElementById("app-mount")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
