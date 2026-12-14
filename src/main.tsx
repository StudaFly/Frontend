import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppProvider } from "@/core/providers/AppProvider";
import { startApp } from "@/core/auth/microsoftRedirectBridge";
import "@/core/i18n"; // Import i18n configuration
import App from "./App";
import "./index.css";

function renderApp() {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <AppProvider>
        <App />
      </AppProvider>
    </StrictMode>
  );
}

// Inside a Microsoft sign-in popup, the page only hands the response back to the app.
void startApp(renderApp);
