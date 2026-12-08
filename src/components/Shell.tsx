import { useEffect, useRef, useState, type ReactNode } from "react";
import { isSampleRoute } from "../lib/route";

export function Wordmark({ small = false, href = "#/today" }: { small?: boolean; href?: string }) {
  return (
    <a className={`brand${small ? " brand--small" : ""}`} href={href} aria-label="Morrow">
      <span className="brand__name">Morrow</span>
      <span className="brand__mark" aria-hidden="true" />
    </a>
  );
}

const NAV = [
  { key: "today", label: "Today" },
  { key: "patterns", label: "Patterns" },
];

const MORE = [
  { key: "history", label: "History" },
  { key: "calendar", label: "Calendar" },
  { key: "settings", label: "Settings" },
  { key: "plans", label: "Plans" },
  { key: "safety", label: "Support" },
];

type Active = "today" | "patterns" | "history" | "calendar" | "settings" | "plans" | "safety" | null;

export function Shell({
  active,
  crumbs,
  actions,
  children,
}: {
  active: Active;
  crumbs: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const sample = isSampleRoute();
  const prefix = sample ? "/sample" : "";
  const [menu, setMenu] = useState(false);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const moreActive = active !== null && active !== "today" && active !== "patterns";

  useEffect(() => {
    if (!menu) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenu(false);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="app-shell">
        <header className="topbar">
          <div className="topbar__inner">
            <Wordmark small href={`#${prefix}/today`} />
            <nav className="topnav" aria-label="Main">
              {NAV.map((item) => (
                <a
                  key={item.key}
                  className="topnav__link"
                  href={`#${prefix}/${item.key}`}
                  aria-current={active === item.key ? "page" : undefined}
                >
                  {item.label}
                </a>
              ))}
              <button
                className="topnav__link topnav__more"
                type="button"
                aria-expanded={menu}
                aria-controls="app-menu"
                aria-current={moreActive ? "page" : undefined}
                onClick={() => setMenu(true)}
              >
                More
              </button>
            </nav>
            <div className="topbar__actions">{actions}</div>
          </div>
        </header>
        <main className="main" id="main">
          <span className="sr-only">{crumbs}</span>
          {sample ? (
            <div className="sample-bar" role="status">
              <span>
                <strong>Sample days.</strong> This is not your journal. Nothing here starts a trial or enters your
                arithmetic.
              </span>
              <a className="link link--moss" href="#/welcome">
                Leave sample
              </a>
            </div>
          ) : null}
          {children}
        </main>
      </div>

      {menu ? (
        <div
          className="app-menu"
          id="app-menu"
          role="dialog"
          aria-modal="true"
          aria-label="More"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setMenu(false);
          }}
        >
          <div className="app-menu__panel">
            <div className="app-menu__top">
              <Wordmark href={`#${prefix}/today`} />
              <button ref={closeRef} className="app-menu__close" type="button" onClick={() => setMenu(false)}>
                Close
              </button>
            </div>
            <nav className="app-menu__nav" aria-label="More sections">
              {MORE.map((item) => (
                <a
                  key={item.key}
                  href={`#${prefix}/${item.key}`}
                  aria-current={active === item.key ? "page" : undefined}
                  onClick={() => setMenu(false)}
                >
                  {item.label}
                </a>
              ))}
              <button
                className="app-menu__guide"
                type="button"
                onClick={() => {
                  setMenu(false);
                  window.setTimeout(() => window.dispatchEvent(new Event("morrow:guide")), 0);
                }}
              >
                Walkthrough
              </button>
            </nav>
            <div className="app-menu__foot">
              <a href={`#${prefix}/today`} onClick={() => setMenu(false)}>
                Back to today
              </a>
              <p>Stored in this browser. Not encrypted at rest.</p>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
