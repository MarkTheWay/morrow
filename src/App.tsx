import { Component, Fragment, useEffect, type ErrorInfo, type ReactNode } from "react";
import { navigate, useRoute } from "./lib/route";
import { logEvent } from "./lib/log";
import { todayKey } from "./lib/dates";
import { useToday } from "./lib/useToday";
import { downloadFile } from "./lib/export";
import { useTheme } from "./lib/theme";
import { deleteEverything, dismissConflict, reloadFromStorage, useMorrow } from "./state/store";
import { accountId, accountsEnabled } from "./lib/account";
import { Login } from "./screens/Login";
import { Welcome } from "./screens/Welcome";
import { Today } from "./screens/Today";
import { Patterns } from "./screens/Patterns";
import { Receipt } from "./screens/Receipt";
import { History } from "./screens/History";
import { Calendar } from "./screens/Calendar";
import { Settings } from "./screens/Settings";
import { Safety } from "./screens/Safety";
import { Plans } from "./screens/Plans";
import { Preloader } from "./components/Preloader";
import { Guide } from "./components/Guide";

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logEvent("error", "screen.render.failed", `${error.name}: ${info.componentStack?.slice(0, 160) ?? ""}`);
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="recovery" id="main">
        <span className="eyebrow">A problem on this screen</span>
        <h1>Morrow could not draw this page.</h1>
        <p>
          Nothing was deleted. Your journal is still in this browser. Reload the page to try again, or export a copy
          from Settings if the page stays closed.
        </p>
        <button className="btn btn--primary" type="button" onClick={() => window.location.reload()}>
          Reload Morrow
        </button>
      </main>
    );
  }
}

function Recovery({ raw }: { raw: string }) {
  return (
    <main className="recovery" id="main">
      <span className="eyebrow">A newer or unknown journal</span>
      <h1>This browser holds a format Morrow does not recognise.</h1>
      <p>
        Nothing has been overwritten. You can export the raw record, then reset this browser if you want to start
        again. A reset removes every Morrow key from this browser.
      </p>
      <div className="cluster">
        <button
          className="btn btn--primary"
          type="button"
          onClick={() => downloadFile(`morrow-raw-${todayKey()}.json`, raw, "application/json")}
        >
          Export the raw record
        </button>
        <button
          className="btn btn--clay"
          type="button"
          onClick={() => {
            deleteEverything();
            navigate("/welcome");
          }}
        >
          Reset this browser
        </button>
      </div>
      <p className="mono faint">The raw record is not analysed or changed by Morrow.</p>
    </main>
  );
}

function NotFound() {
  return (
    <main className="recovery" id="main">
      <span className="eyebrow">Not a page</span>
      <h1>This address does not exist.</h1>
      <p>Nothing is broken in the journal. Use one of these to get back.</p>
      <div className="cluster">
        <a className="btn btn--primary" href="#/today">
          Today
        </a>
        <a className="btn btn--secondary" href="#/patterns">
          Patterns
        </a>
        <a className="btn btn--secondary" href="#/calendar">
          Calendar
        </a>
      </div>
    </main>
  );
}

function Screen() {
  const route = useRoute();
  const today = useToday();
  const { unknownRaw, conflict, storageError, data } = useMorrow();
  useTheme();

  const [first, second] = route.segments;
  const hasJournal = Boolean(data.profile.onboardingCompletedAt);

  // A returning person should land in the journal, not on the advert.
  useEffect(() => {
    if (!first && !route.sample && hasJournal) navigate("/today");
  }, [first, route.sample, hasJournal]);

  useEffect(() => {
    window.scrollTo(0, 0);
    const names: Record<string, string> = {
      "": "Morrow",
      welcome: "Welcome · Morrow",
      today: "Today · Morrow",
      patterns: "Patterns · Morrow",
      future: "Patterns · Morrow",
      reading: "Today · Morrow",
      receipt: "Receipt · Morrow",
      history: "History · Morrow",
      time: "History · Morrow",
      calendar: "Calendar · Morrow",
      settings: "Settings · Morrow",
      safety: "Safety · Morrow",
      plans: "Plans · Morrow",
    };
    document.title = names[route.segments[0] ?? ""] ?? "Morrow";
  }, [route.segments]);

  if (accountsEnabled && !accountId && !route.sample && first && first !== "welcome" && first !== "safety") {
    return <Login />;
  }
  if (unknownRaw) return <Recovery raw={unknownRaw} />;

  let screen: ReactNode;
  if (!first) {
    screen = route.sample ? <History /> : hasJournal ? <Today key={today} date={today} /> : <Welcome />;
  } else if (first === "welcome") {
    screen = <Welcome />;
  } else if (first === "today") {
    screen = <Today key={second ?? today} date={second ?? today} />;
  } else if (first === "patterns" || first === "future") {
    screen = <Patterns />;
  } else if (first === "reading") {
    screen = <Today key={second ?? today} date={second ?? today} />;
  } else if (first === "receipt") {
    screen = <Receipt date={second ?? todayKey()} />;
  } else if (first === "history") {
    screen = <History />;
  } else if (first === "time") {
    screen = second === "patterns" || second === "future" ? <Patterns /> : <History />;
  } else if (first === "calendar") {
    screen = <Calendar />;
  } else if (first === "settings") {
    screen = <Settings />;
  } else if (first === "safety") {
    const mode = route.query.get("mode") === "high" ? "high" : "ambiguous";
    screen = <Safety mode={mode} date={route.query.get("date")} />;
  } else if (first === "plans") {
    screen = <Plans />;
  } else {
    screen = <NotFound />;
  }

  return (
    <>
      {conflict ? (
        <div className="app-alert" role="alert">
          <span>
            <strong>Another tab changed this journal.</strong> Reload to see the newer copy; this tab will not overwrite
            it silently.
          </span>
          <span className="cluster">
            <button className="btn btn--secondary btn--sm" type="button" onClick={reloadFromStorage}>
              Reload the newer copy
            </button>
            <button className="btn btn--ghost btn--sm" type="button" onClick={dismissConflict}>
              Keep this copy for now
            </button>
          </span>
        </div>
      ) : null}
      {storageError && !route.sample ? (
        <div className="app-alert app-alert--clay" role="alert">
          <span>{storageError}</span>
        </div>
      ) : null}
      {/* Direct hash changes can keep the same editor mounted across journals. */}
      <Fragment key={route.sample ? "sample" : "personal"}>{screen}</Fragment>
    </>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <Preloader />
      <Screen />
      <Guide />
    </ErrorBoundary>
  );
}
