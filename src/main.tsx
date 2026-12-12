import "@fontsource/spectral/300.css";
import "@fontsource/spectral/400-italic.css";
import "@fontsource/archivo/400.css";
import "@fontsource/archivo/500.css";
import "@fontsource/archivo/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/design.css";
import "./styles/app.css";
import "./styles/vana.css";
import "./styles/app-skin.css";
import "./styles/routines.css";
import { App } from "./App";
import { accountId, accountsEnabled, initializeAccount } from "./lib/account";
import { initStore } from "./state/store";

const root = document.getElementById("root");
if (!root) throw new Error("Morrow could not find its root element.");

const app = createRoot(root);
if (accountsEnabled) app.render(<main className="page" role="status">Checking your account…</main>);
initializeAccount().then(() => {
  if (!accountsEnabled || accountId) initStore();
  app.render(<StrictMode><App /></StrictMode>);
}).catch(() => {
  app.render(
    <main className="page">
      <p role="alert">We couldn’t verify your account. Your local journal hasn’t changed.</p>
      <button className="btn btn--primary" onClick={() => location.reload()}>Try again</button>
    </main>,
  );
});
