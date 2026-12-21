import { useEffect, useState } from "react";
import { disableGoogleAnalytics, loadGoogleAnalytics } from "../lib/analytics";

type ConsentChoice = "accepted" | "declined";

const STORAGE_KEY = "securiq-cookie-consent";

function getStoredChoice(): ConsentChoice | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "accepted" || value === "declined" ? value : null;
  } catch {
    return null;
  }
}

function storeChoice(choice: ConsentChoice) {
  try {
    window.localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Ignore private-browsing storage errors.
  }
}

export function CookieConsent({ onNavigate }: { onNavigate?: (route: string) => void } = {}) {
  const [choice, setChoice] = useState<ConsentChoice | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = getStoredChoice();
    setChoice(stored);
    setHydrated(true);
    if (stored === "accepted") {
      loadGoogleAnalytics();
    } else if (stored === "declined") {
      disableGoogleAnalytics();
    }
  }, []);

  function handleAccept() {
    storeChoice("accepted");
    setChoice("accepted");
    loadGoogleAnalytics();
  }

  function handleDecline() {
    storeChoice("declined");
    setChoice("declined");
    disableGoogleAnalytics();
  }

  // Always show until the user makes an explicit choice (UK GDPR / GDPR / DPDP compliant opt-in).
  if (!hydrated || choice !== null) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      aria-describedby="cookie-consent-description"
      className="fixed inset-x-0 bottom-0 z-[90] border-t border-slate-200 bg-white/95 px-6 py-4 text-slate-900 shadow-lg backdrop-blur-md dark:border-slate-800 dark:bg-[#0b1220]/95 dark:text-slate-100"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p id="cookie-consent-description" className="max-w-2xl text-sm text-slate-700 dark:text-slate-300">
          We use essential storage for site functionality and optional analytics cookies (Google Analytics 4)
          to understand site usage. Analytics cookies are <strong>only set if you accept</strong>. See our{" "}
          <a
            href="/privacy"
            onClick={(e) => {
              if (onNavigate) {
                e.preventDefault();
                onNavigate("leg-01");
              }
            }}
            className="underline font-medium text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
          >
            Privacy Policy
          </a>{" "}
          and{" "}
          <a
            href="/cookies"
            onClick={(e) => {
              if (onNavigate) {
                e.preventDefault();
                onNavigate("leg-03");
              }
            }}
            className="underline font-medium text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
          >
            Cookie Policy
          </a>
          .
        </p>
        <div className="flex flex-shrink-0 gap-2">
          <button
            type="button"
            onClick={handleDecline}
            className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={handleAccept}
            className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
