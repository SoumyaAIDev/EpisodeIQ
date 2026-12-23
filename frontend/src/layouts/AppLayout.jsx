
import { NavLink, Outlet } from "react-router-dom";

import {
  BarChart3,
  Bot,
  Download,
  LayoutDashboard,
  MessagesSquare,
  PlusCircle,
  Search,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/add", label: "Add podcast", icon: PlusCircle },
  { to: "/chat", label: "Chat", icon: MessagesSquare },
  { to: "/research", label: "Research", icon: Search },
  { to: "/agent", label: "Agent", icon: Bot },
  { to: "/evaluation", label: "Evaluation", icon: BarChart3 },
];

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <svg
        viewBox="0 0 32 32"
        className="h-8 w-8"
        aria-hidden="true"
      >
        <rect
          width="32"
          height="32"
          rx="8"
          fill="#4A2D7A"
        />

        <path
          d="M9 20v-8M13 23V9M17 19v-6M21 22V10M25 18v-4"
          stroke="#F0B14A"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>

      <span className="font-bold leading-tight">
        Podcast
        <br />
        Research Agent
      </span>
    </div>
  );
}

function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const rememberPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const installed = () => setInstallPrompt(null);

    window.addEventListener("beforeinstallprompt", rememberPrompt);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener("beforeinstallprompt", rememberPrompt);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  const install = async () => {
    if (!installPrompt) {
      setHelpOpen(true);
      return;
    }
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  return (
    <>
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-surface/90 px-4 text-sm font-semibold text-ink shadow-sm transition hover:border-plum-500 hover:bg-white"
        aria-label="Install Podcast Research Agent on this device"
      >
        <Download className="h-4 w-4 text-plum-700" aria-hidden="true" />
        <span>Install app</span>
      </button>

      {helpOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-ink/45 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setHelpOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-title"
            className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-plum-700">Take it with you</p>
                <h2 id="install-title" className="mt-2 text-xl font-bold text-ink">Install the podcast app</h2>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="rounded-full p-2 text-muted hover:bg-paper hover:text-ink"
                aria-label="Close install instructions"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-4 text-sm leading-6 text-muted">
              This is an installable web app. On Android, open your browser menu and choose “Install app” or “Add to Home screen.” On iPhone, open the Share menu in Safari and choose “Add to Home Screen.”
            </p>
            <p className="mt-3 text-xs leading-5 text-muted">
              Installation is available when this site is opened from localhost or a secure HTTPS address. This installs the website on your device; it is not a separate APK download.
            </p>
          </section>
        </div>
      )}
    </>
  );
}

export default function AppLayout() {
  const linkClass = ({ isActive }) =>
    `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors ${
      isActive
        ? "bg-plum-700 text-white shadow-sm shadow-plum-900/15"
        : "text-muted hover:bg-plum-50 hover:text-ink"
    }`;

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="z-20 border-b border-line/80 bg-white/85 shadow-sm backdrop-blur-xl md:sticky md:top-4 md:ml-4 md:my-4 md:h-[calc(100vh-2rem)] md:w-64 md:shrink-0 md:rounded-3xl md:border md:shadow-xl">
        <div className="flex items-center justify-between gap-3 p-4 md:block md:p-5">
          <Logo />
          <span className="rounded-full bg-plum-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-plum-700 md:hidden">
            Podcast studio
          </span>
        </div>

        <nav
          aria-label="Main"
          className="flex gap-1 overflow-x-auto px-2 pb-3 md:flex-col md:overflow-visible md:px-3 md:pb-3"
        >
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={linkClass}
            >
              <Icon
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-5 sm:px-8 sm:py-8 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-5 flex items-center justify-between gap-3">
            <p className="hidden text-xs font-semibold uppercase tracking-[0.2em] text-muted sm:block">
              Listen closer. Think deeper.
            </p>
            <div className="ml-auto">
              <InstallAppButton />
            </div>
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
