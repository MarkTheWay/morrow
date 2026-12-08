import { useEffect, useRef, useState, type ReactNode } from "react";
import { completeOnboarding, useMorrow } from "../state/store";
import { navigate } from "../lib/route";
import { Icon } from "../components/Icon";
import { Aurora } from "../components/Aurora";
import { SoundToggle } from "../components/SoundToggle";
import { AppPreview } from "../components/AppPreview";
import { SmoothWords } from "../components/SmoothWords";
import { ParallaxPhoto } from "../components/ParallaxPhoto";

const LOOP = [
  {
    word: "Write",
    heading: "A few honest lines",
    body: "No prompts to perform for. No streak to protect. Write the day as it actually arrived, in your own words.",
  },
  {
    word: "Notice",
    heading: "The habits inside the words",
    body: "Morrow's AI reader reads ordinary sentences and draws out the habits already inside them, each one tied to the exact sentence that produced it.",
  },
  {
    word: "Save",
    heading: "A reading, not a lock",
    body: "Saving marks the reading and leaves the page open. You can change the words until midnight, and the last saved reading is the one that counts.",
  },
  {
    word: "See",
    heading: "The last three weeks, as lines",
    body: "History counts the days a habit appeared against the days Morrow could read. A blank day is silence, not a zero.",
  },
];

const CHANGE = [
  {
    word: "Change",
    heading: "One habit at a time",
    body: "Preview a single change and hold everything else still. Morrow shows the arithmetic, then names what it cannot know.",
  },
  {
    word: "Test",
    heading: "Seven days of evidence",
    body: "Try a change for a week. The result compares what you observed with the weeks before it, without claiming cause.",
  },
];

const SURFACES = ["The page", "The reading", "The future", "History", "The what-if"];

const LOOP_WORDS = LOOP.map((item) => item.word);

const FAQ = [
  {
    question: "Is Morrow therapy?",
    answer:
      "No. Morrow is a private journal, not medical care. It never diagnoses, predicts disease, estimates a lifespan, or tells you what your body needs.",
  },
  {
    question: "What does Morrow read?",
    answer:
      "Only the words you write. When you press Read the day, today's page (up to 6,000 characters), up to 14 earlier pages (up to 6,000 characters in total) and the habit names already in your history go through Morrow's own server route to the DeepSeek model served by Numes. If that model is at capacity, a Cloudflare Workers AI model may read the same request. No key is stored in this browser. Pages that stop at the safety screen are never sent; the on-device fallback reads them here. A voice note sends its audio once through the same route to Cloudflare's Whisper model to become text, and the recording is never stored or logged.",
  },
  {
    question: "Where is my writing stored?",
    answer:
      "In this browser, under a Morrow key. There is no account, no journal server, no analytics, and no sync. The AI reader sends the page you read through Morrow's server route to the model, but your journal itself stays in this browser. The store is not encrypted at rest, so use a device passcode and a browser profile you trust.",
  },
  {
    question: "What does the seven-day trial include?",
    answer:
      "Seven days free, with no card. Writing, the calendar, history and export stay free after the trial. The what-if opens after seven calendar days and stays open until 30 days after sign-up; after that, the what-if and seven-day tests are the paid part.",
  },
  {
    question: "Can I take my journal with me?",
    answer:
      "Yes. Settings exports the whole journal as JSON or as a readable Markdown diary. No provider key is stored in this browser, so none can be exported.",
  },
  {
    question: "Can I delete everything?",
    answer:
      "Yes. Settings has a two-step delete that removes every Morrow key from this browser. Export a copy first if you want to keep the words.",
  },
];

function useInView<T extends HTMLElement>(options?: IntersectionObserverInit) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      options ?? { rootMargin: "-20% 0px -20% 0px", threshold: 0.01 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [options]);

  return { ref, inView };
}

function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const { ref, inView } = useInView<HTMLDivElement>({ rootMargin: "0px 0px -12% 0px", threshold: 0.08 });
  return (
    <div ref={ref} className={`vana-reveal${inView ? " is-visible" : ""}${className ? ` ${className}` : ""}`}>
      {children}
    </div>
  );
}

export function Welcome() {
  const { data } = useMorrow();
  const [starting, setStarting] = useState(false);
  const [name, setName] = useState(data.profile.name);
  const [birthYear, setBirthYear] = useState(data.profile.birthYear ? String(data.profile.birthYear) : "");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const onboarded = Boolean(data.profile.onboardingCompletedAt);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuClose = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!starting) return;
    window.scrollTo(0, 0);
    const first = document.getElementById("start-name");
    first?.focus();
  }, [starting]);

  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    menuClose.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  function jump(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function go(id: string) {
    setMenuOpen(false);
    window.setTimeout(() => jump(id), 40);
  }

  function start(event: React.FormEvent) {
    event.preventDefault();
    let year: number | null = null;
    if (birthYear.trim()) {
      year = Number(birthYear);
      if (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear()) {
        setError("Use a four-digit birth year between 1900 and this year, or leave it blank.");
        return;
      }
    }
    if (!consent) {
      setError("Please confirm that you understand what this journal is and where it is stored.");
      return;
    }
    setError("");
    completeOnboarding({ name, birthYear: year });
    navigate("/today");
  }

  if (starting) {
    return (
      <main id="main" className="start-page">
        <header className="start-page__top">
          <a className="vana-logo" href="#/welcome" aria-label="Morrow">
            Morrow
          </a>
          <button className="link link--quiet" type="button" onClick={() => setStarting(false)}>
            Back to the welcome
          </button>
        </header>
        <div className="start-page__body">
          <div className="start-page__intro">
            <span className="vana-label">[BEFORE YOU BEGIN]</span>
            <h1 className="start-page__title">
              Start your
              <br />
              journal.
            </h1>
            <p className="start-page__lede">
              No account. No card for seven days. The AI reader is always on; the trial starts when you finish this
              sheet, and your journal is stored only in this browser.
            </p>
            <p className="start-page__fine">
              AI reader always on · one server route when you read · not medical care · not encrypted at rest · export
              or delete everything from Settings
            </p>
          </div>
          <form className="start-form" onSubmit={start} noValidate>
            <label className="field">
              <span className="field__label">Name, if you want one</span>
              <input
                className="input"
                id="start-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="given-name"
                maxLength={60}
              />
            </label>
            <label className="field">
              <span className="field__label">Birth year, optional</span>
              <input
                className="input"
                value={birthYear}
                onChange={(event) => setBirthYear(event.target.value.replace(/[^0-9]/g, "").slice(0, 4))}
                inputMode="numeric"
                autoComplete="bday-year"
                aria-describedby="birth-year-help"
              />
              <span className="field__help" id="birth-year-help">
                Used only to stop the future at age 60. Year precision; it never estimates health or lifespan.
              </span>
            </label>
            <label className="check-row">
              <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
              <span>
                I understand Morrow is not medical care, that pressing Read the day sends this page and up to 14
                earlier pages through Morrow&apos;s server to a model provider, and that this browser store is not
                encrypted.
              </span>
            </label>
            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}
            <button className="btn btn--primary btn--wide" type="submit">
              Start my 7 days
              <Icon name="arrow" size={16} />
            </button>
            <p className="start-page__terms">7 days free · no card · journal stored only in this browser</p>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main id="main" className="vana">
      <Aurora tone="purple" speed={0.7} intensity={1.08} className="vana__aurora" />
      <div className="vana__shade" aria-hidden="true" />
      <div className="vana__grain" aria-hidden="true" />

      <header className="vana-nav">
        <a className="vana-logo" href="#/welcome" aria-label="Morrow">
          Morrow
        </a>
        <nav className="vana-nav__links" aria-label="Sections">
          <a
            href="#about"
            onClick={(event) => {
              event.preventDefault();
              jump("about");
            }}
          >
            About
          </a>
          <a
            href="#the-loop"
            onClick={(event) => {
              event.preventDefault();
              jump("the-loop");
            }}
          >
            The loop
          </a>
          <a
            href="#the-journal"
            onClick={(event) => {
              event.preventDefault();
              jump("the-journal");
            }}
          >
            The journal
          </a>
          <a
            href="#future"
            onClick={(event) => {
              event.preventDefault();
              jump("future");
            }}
          >
            Future
          </a>
          <a
            href="#faq"
            onClick={(event) => {
              event.preventDefault();
              jump("faq");
            }}
          >
            FAQ
          </a>
        </nav>
        <div className="vana-nav__actions">
          {onboarded ? (
            <a className="vana-button" href="#/today">
              Open today
            </a>
          ) : (
            <button className="vana-button" type="button" onClick={() => setStarting(true)}>
              Begin a journal
            </button>
          )}
          <button
            className="vana-menu-button"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="vana-mobile"
            onClick={() => setMenuOpen(true)}
          >
            Menu
          </button>
        </div>
      </header>

      {menuOpen ? (
        <div
          className="vana-mobile"
          id="vana-mobile"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setMenuOpen(false);
          }}
        >
          <div className="vana-mobile__panel">
            <div className="vana-mobile__top">
              <a className="vana-logo" href="#/welcome" aria-label="Morrow">
                Morrow
              </a>
              <button ref={menuClose} type="button" onClick={() => setMenuOpen(false)}>
                Close
              </button>
            </div>
            <nav className="vana-mobile__nav" aria-label="Sections, menu">
              <a
                href="#about"
                onClick={(event) => {
                  event.preventDefault();
                  go("about");
                }}
              >
                About
              </a>
              <a
                href="#the-loop"
                onClick={(event) => {
                  event.preventDefault();
                  go("the-loop");
                }}
              >
                The loop
              </a>
              <a
                href="#the-journal"
                onClick={(event) => {
                  event.preventDefault();
                  go("the-journal");
                }}
              >
                The journal
              </a>
              <a
                href="#future"
                onClick={(event) => {
                  event.preventDefault();
                  go("future");
                }}
              >
                Future
              </a>
              <a
                href="#faq"
                onClick={(event) => {
                  event.preventDefault();
                  go("faq");
                }}
              >
                FAQ
              </a>
            </nav>
            <div className="vana-mobile__foot">
              {onboarded ? (
                <a href="#/today">Open today</a>
              ) : (
                <button
                  className="vana-button"
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setStarting(true);
                  }}
                >
                  Begin a journal
                </button>
              )}
              <a href="#/sample/today">Read a sample day</a>
              <a href="#/plans">Plans</a>
              <p>Local-first · no account · no analytics</p>
            </div>
          </div>
        </div>
      ) : null}

      <section className="vana-hero">
        <h1 className="vana-hero__title">
          <span>Write a few</span>
          <span>honest lines</span>
          <span>see what they</span>
          <span>add up to.</span>
        </h1>
        <div className="vana-hero__foot">
          <p className="vana-hero__intro">
            Morrow is the private journal that finds the habits inside your own words and shows you the sentence each
            one came from.
          </p>
          <span className="vana-hero__scroll">Scroll to read · (01)</span>
        </div>
      </section>

      <SoundToggle />

      <section className="vana-break" id="about">
        <p>
          Morrow holds the last three weeks as evidence, not a verdict. A day you did not write is silence, not a
          zero. A day you wrote but did not mention a habit is also silence. One day is a lens.
        </p>
      </section>

      <section className="vana-list" id="the-loop">
        <div className="vana-list__stage">
          <span className="vana-label vana-list__label">[THE LOOP]</span>
          <SmoothWords words={LOOP_WORDS} />
        </div>
        <Reveal className="vana-benefits">
          {LOOP.map((item) => (
            <article key={item.word}>
              <h3>{item.heading}</h3>
              <p>{item.body}</p>
            </article>
          ))}
        </Reveal>
      </section>

      <section className="vana-cards">
        <Reveal className="vana-card-grid">
          <article className="vana-card vana-card--one">
            <span className="vana-card__num">01</span>
            <h2>Explore with curiosity</h2>
            <p>Write the day without performing it. Morrow only reads what you choose to put on the page.</p>
          </article>
          <article className="vana-card vana-card--two">
            <span className="vana-card__num">02</span>
            <h2>Notice without judgement</h2>
            <p>No diagnosis, no score, no shame. A quote, a sentence, and one quiet correction if it is wrong.</p>
          </article>
          <article className="vana-card vana-card--three">
            <span className="vana-card__num">03</span>
            <h2>See where the days could lead</h2>
            <p>
              Seven parts of a life, drawn from your sentences, with the habits and choices behind them. A possibility,
              not a forecast.
            </p>
          </article>
        </Reveal>
        <Reveal className="vana-quote">
          <p>
            The act of writing is a reminder to pay attention. It is the first thing we do with a day, and the last
            thing we understand about it.
          </p>
        </Reveal>
      </section>

      <ParallaxPhoto
        tone="ember"
        label="A layered mountain horizon at dawn, tinted ember"
      />

      <section className="vana-feature" id="one-day">
        <span className="vana-label vana-feature__label">[ONE DAY]</span>
        <h2 className="vana-feature__title vana-feature__title--ember">
          <span>One day</span>
          <span>is a lens,</span>
          <span>not a verdict.</span>
        </h2>
        <div className="vana-feature__copy">
          <p>
            A single entry is not a trend. The future fills from days with a reading, and it stays quiet until there
            is something honest to draw. What you did not write stays silent, and what you did write keeps its source.
          </p>
          <a className="vana-inline-link" href="#/sample/today">
            Read a sample day
            <Icon name="arrow" size={14} />
          </a>
        </div>
      </section>

      <section className="vana-list vana-list--time" id="future">
        <div className="vana-list__stage">
          <span className="vana-label vana-list__label">[THE FUTURE]</span>
          <SmoothWords words={SURFACES} small />
        </div>
        <Reveal className="vana-benefits vana-benefits--time">
          <article>
            <h3>Three weeks is evidence.</h3>
            <p>A habit counted against the days with a reading, not against a perfect month.</p>
          </article>
          <article>
            <h3>A pattern can point ahead.</h3>
            <p>
              One cautious possibility per confirmed habit, with its source and its limits. Never a prediction about a
              person.
            </p>
          </article>
          <article>
            <h3>A blank day is silence.</h3>
            <p>Not a zero, not a broken streak, not a debt to make up.</p>
          </article>
        </Reveal>
      </section>

      <ParallaxPhoto
        tone="violet"
        label="A layered mountain horizon at dusk, tinted violet"
      />

      <section className="vana-feature" id="the-journal">
        <span className="vana-label vana-feature__label">[THE JOURNAL]</span>
        <h2 className="vana-feature__title vana-feature__title--violet">
          <span>Seven parts</span>
          <span>of a life,</span>
          <span>drawn from words.</span>
        </h2>
        <div className="vana-feature__copy">
          <p>
            Health, energy, mind, money, work, relationships and home, each one built from the habits and sentences
            you actually wrote. Open one to see 1, 3, 6 and 12 months ahead.
          </p>
          <a className="vana-inline-link" href="#/sample/future">
            See the future
            <Icon name="arrow" size={14} />
          </a>
        </div>
      </section>

      <section className="vana-previews">
        <Reveal className="vana-preview-grid">
          <div className="vana-preview vana-preview--left">
            <AppPreview variant="today" />
          </div>
          <div className="vana-preview">
            <AppPreview variant="reading" />
          </div>
          <div className="vana-preview vana-preview--left">
            <AppPreview variant="history" />
          </div>
          <div className="vana-preview">
            <AppPreview variant="calendar" />
          </div>
        </Reveal>
        <Reveal>
          {onboarded ? (
            <a className="vana-download" href="#/today">
              Open the journal
            </a>
          ) : (
            <button className="vana-download" type="button" onClick={() => setStarting(true)}>
              Open the journal
            </button>
          )}
        </Reveal>
      </section>

      <section className="vana-cards vana-cards--change">
        <Reveal className="vana-card-grid vana-card-grid--two">
          {CHANGE.map((item, index) => (
            <article className={`vana-card vana-card--change-${index + 1}`} key={item.word}>
              <span className="vana-card__num">0{index + 4}</span>
              <h2>{item.word} one habit</h2>
              <p>{item.body}</p>
            </article>
          ))}
        </Reveal>
      </section>

      <section className="vana-faq" id="faq">
        <header className="vana-faq__head">
          <span className="vana-label">[FAQ]</span>
          <h2>Frequently asked questions</h2>
        </header>
        <div className="vana-faq__list">
          {FAQ.map((item) => (
            <details key={item.question} className="vana-faq__item">
              <summary>
                {item.question}
                <span className="vana-faq__icon" aria-hidden="true">
                  +
                </span>
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="vana-footer">
        <div className="vana-footer__line" />
        <div className="vana-footer__grid">
          <a className="vana-footer__logo" href="#/welcome" aria-label="Morrow">
            Morrow
          </a>
          <div className="vana-footer__column">
            <span>Journal</span>
            <a href="#/sample/today">Today</a>
            <a href="#/sample/future">Future</a>
            <a href="#/sample/calendar">Calendar</a>
          </div>
          <div className="vana-footer__column">
            <span>Trust</span>
            <a href="#/settings">Privacy</a>
            <a href="#/settings">Export &amp; delete</a>
            <a href="#/plans">Plans</a>
          </div>
          <div className="vana-footer__column vana-footer__column--wide">
            <span>Begin</span>
            {onboarded ? (
              <a className="vana-button" href="#/today">
                Continue writing
              </a>
            ) : (
              <button className="vana-button" type="button" onClick={() => setStarting(true)}>
                Begin a journal
              </button>
            )}
            <p>Seven days free · no card · no account</p>
          </div>
        </div>
        <div className="vana-footer__bottom">
          <span>© 2026 Morrow</span>
          <span>Local-first · one server route · no analytics</span>
          <span>Not medical care</span>
        </div>
      </footer>
    </main>
  );
}
