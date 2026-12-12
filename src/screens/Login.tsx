import { useState } from "react";
import { MorrowLogo } from "../components/MorrowLogo";
import { loginFailed, providers, signIn } from "../lib/account";

export function Login() {
  const [failed, setFailed] = useState(loginFailed);
  const [busy, setBusy] = useState("");
  async function connect(provider: keyof typeof providers) {
    setFailed(false);
    setBusy(provider);
    try {
      await signIn(provider);
    } catch {
      setBusy("");
      setFailed(true);
    }
  }
  return (
    <main className="page" style={{ width: "min(520px, 100% - 40px)", marginInline: "auto", display: "grid", gap: 22 }}>
      <a className="vana-logo" href="#/welcome" aria-label="Morrow home"><MorrowLogo /></a>
      <h1 className="page-title">Sign in.</h1>
      <p className="lede">New here? Choose a provider to create your Morrow account.</p>
      <div style={{ display: "grid", gap: 12 }}>
        {(Object.keys(providers) as Array<keyof typeof providers>).map(provider => (
          <button key={provider} className="btn btn--primary" disabled={Boolean(busy)}
            onClick={() => void connect(provider)}>
            {busy === provider ? "Opening" : "Continue with"} {providers[provider]}
          </button>
        ))}
      </div>
      {failed && <p role="alert">Sign-in didn’t finish. Try again or choose another provider.</p>}
      <p>Entries stay in this browser. Signing in on another device won’t transfer them.</p>
      <a className="link" href="#/welcome">Back to Morrow</a>
    </main>
  );
}
