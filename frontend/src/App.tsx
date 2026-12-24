import { useEffect, useRef, useState } from "react";
import { getHealth } from "./api";
import { AuthProvider, useAuth } from "./auth";
import SingleBill from "./components/SingleBill";
import BatchRun from "./components/BatchRun";
import MyBills from "./components/MyBills";
import AuthModal from "./components/AuthModal";
import ErrorBoundary from "./components/ErrorBoundary";
import Toaster from "./components/Toaster";
import TeamFooter from "./components/TeamFooter";
import { Bolt, Gauge, Info, FileDoc, Folder, LogOut, Moon, Sun, Upload } from "./components/Icons";
import { applyTheme, initialTheme, type Theme } from "./theme";
import { toast } from "./toast";
import { REPO_URL, STATIC_DEMO } from "./env";


type Mode = "single" | "batch" | "mine";

function UserMenu({ onMyBills }: { onMyBills: () => void }) {
  const { user, signOut, openAuth } = useAuth();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    window.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); window.removeEventListener("keydown", esc); };
  }, [open]);

  if (!user) return <button className="btn ghost header-signin" onClick={() => openAuth("signin")}>Sign in</button>;

  const initials = user.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className="user-menu" ref={box}>
      <button className="avatar" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Account menu">{initials}</button>
      {open && (
        <div className="menu card" role="menu">
          <div className="menu-head"><p className="menu-name">{user.name}</p><p className="muted small">{user.email}</p></div>
          <button role="menuitem" onClick={() => { setOpen(false); onMyBills(); }}><Folder /> My bills</button>
          <button role="menuitem" onClick={async () => { setOpen(false); await signOut(); toast("Signed out"); }}><LogOut /> Sign out</button>
        </div>
      )}
    </div>
  );
}

function Shell() {
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>("single");
  const [resetKey, setResetKey] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => applyTheme(theme), [theme]);
  useEffect(() => {
    if (STATIC_DEMO) return;
    getHealth()
      .then((h) => !h.api_key_set && setProblem("samples"))
      .catch((e: Error) => setProblem(e.message));
  }, []);

  const go = (m: Mode) => { setMode(m); window.scrollTo({ top: 0 }); };
  const goHome = () => { setMode("single"); setResetKey((k) => k + 1); window.scrollTo({ top: 0 }); };
  const howItWorks = () => {
    if (!document.getElementById("how")) goHome();
    setTimeout(() => document.getElementById("how")?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  return (
    <>
      <div className="bg-wash" aria-hidden="true" />
      <header className="topbar">
        <div className="topbar-inner">
          <button className="brand" onClick={goHome} aria-label="Bijli Buddy home">
            <span className="brand-mark"><Bolt /></span>
            <span className="brand-text">
              <span className="brand-name">Bijli Buddy</span>
              <span className="brand-tag">Your friendly bill checker</span>
            </span>
          </button>

          <nav className="nav" aria-label="Main">
            <button aria-current={mode === "single"} onClick={goHome}><Gauge /> Home</button>
            {user
              ? <button aria-current={mode === "mine"} onClick={() => go("mine")}><Folder /> My bills</button>
              : <button onClick={howItWorks}><Info /> How it works</button>}
            {STATIC_DEMO && <a className="nav-link" href={REPO_URL} target="_blank" rel="noreferrer">GitHub</a>}
          </nav>

          <div className="header-actions"><span className="workspace-label">Assalam-o-Alaikum! Let's make sense of your bill ⚡</span>
            <button
              className="theme-toggle"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              title={theme === "dark" ? "Light theme" : "Dark theme"}
            >
              {theme === "dark" ? <Sun /> : <Moon />}
            </button>
            {!STATIC_DEMO && <UserMenu onMyBills={() => go("mine")} />}
            {!STATIC_DEMO && problem !== "samples" && <button className="btn primary header-cta" aria-label="Upload bill" onClick={() => { goHome(); requestAnimationFrame(() => document.getElementById("bill-picker")?.click()); }}>
              <Upload /> <span className="cta-text">Check my bill</span>
            </button>}
          </div>
        </div>
      </header>

      <div className="app">
        {problem !== "samples" && problem && <p className="banner error">{problem}</p>}
        {STATIC_DEMO && (
          <p className="banner demo">
            Online demo: open a sample bill to explore every feature. To read your own bill, run Bijli Buddy on your
            computer (<a href={REPO_URL} target="_blank" rel="noreferrer">setup on GitHub</a>).
          </p>
        )}
        <main>
          <ErrorBoundary key={`${mode}-${resetKey}`}>
            {mode === "single" && <SingleBill demo={STATIC_DEMO || problem === "samples"} key={resetKey} onMyBills={() => go("mine")} />}
            {mode === "batch" && (problem === "samples" ? <section className="card pad"><h1>Batch export</h1><p>Set GEMINI_API_KEY in the project .env file, restart the server and refresh this page to analyze multiple bills.</p><button className="btn ghost" onClick={goHome}>Explore sample bills</button></section> : <BatchRun />)}
            {mode === "mine" && <MyBills />}
          </ErrorBoundary>
        </main>
      </div>

      <AuthModal />
      <Toaster />
      <footer className="footer">
        <TeamFooter />
        <div className="footer-inner">
          <span className="brand-mini"><span className="brand-mark sm"><Bolt /></span> Bijli Buddy</span>
          <span>Works with K-Electric, IESCO, LESCO and other electricity bills. Your name, address and CNIC are never stored.</span>
          <span className="footer-credit">Built with <span className="heart">♥</span> by <b>Vikram</b> &amp; <b>Murtaza</b>
            {!STATIC_DEMO && <> · <button className="link subtle" onClick={() => go("batch")}><FileDoc /> Advanced: batch export</button></>}
          </span>
        </div>
      </footer>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
