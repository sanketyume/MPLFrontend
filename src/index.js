import React from "react";
import ReactDOM from "react-dom/client";
import "@/index.css";
import App from "@/App";
import { Toaster } from 'sonner';
import * as serviceWorkerRegistration from './serviceWorkerRegistration';
import './setupConsole'; // Suppress development-only console errors

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <App />
    <Toaster position="top-right" richColors />
  </React.StrictMode>,
);

// Register service worker for PWA functionality
serviceWorkerRegistration.register();

// Initialize install prompt
serviceWorkerRegistration.initializeInstallPrompt();
