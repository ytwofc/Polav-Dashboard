import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/landing.css";
import "./styles/dashboard.css";
import "./styles/editor.css";
import App from "./App.jsx";
import { AuthProvider } from "./hooks/useAuth.jsx";
import { ToastProvider } from "./hooks/useToast.jsx";
import { ErrorBoundary } from "./components/ErrorBoundary.jsx";
import { Router } from "./lib/router.jsx";

createRoot(document.getElementById("root")).render(
  <ErrorBoundary><Router><ToastProvider><AuthProvider><App /></AuthProvider></ToastProvider></Router></ErrorBoundary>
);
