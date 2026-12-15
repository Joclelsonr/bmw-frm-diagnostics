import "./index.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { ObdConnectionProvider } from "./features/connection/context/ObdConnectionProvider.tsx";

import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ObdConnectionProvider>
      <App />
    </ObdConnectionProvider>
  </StrictMode>,
);
