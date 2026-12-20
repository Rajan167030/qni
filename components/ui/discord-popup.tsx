"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";

/**
 * Discord invite popup, shown site-wide (except admin pages).
 *
 * Set the invite link here. While it is empty the popup never renders.
 */
export const DISCORD_INVITE_URL = "https://discord.gg/z7NbtCn8h";

const STORAGE_KEY = "qng_discord_popup";
const SHOW_AFTER_MS = 8000;
const SNOOZE_DAYS = 7;
// Internal tools where the invite would just get in the way.
const HIDDEN_PATH_PREFIXES = ["/admin", "/dashboard", "/quick-post", "/team-portal"];

type StoredState = { joined?: boolean; dismissedAt?: number };

function readState(): StoredState {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") as StoredState;
  } catch {
    return {};
  }
}

function writeState(state: StoredState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage unavailable (private mode etc.) — popup simply shows again next visit.
  }
}

function DiscordLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

export function DiscordPopup() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  const hiddenHere = HIDDEN_PATH_PREFIXES.some((p) => pathname?.startsWith(p));

  useEffect(() => {
    if (!DISCORD_INVITE_URL || hiddenHere) {
      setVisible(false);
      return;
    }
    const state = readState();
    if (state.joined) return;
    if (state.dismissedAt && Date.now() - state.dismissedAt < SNOOZE_DAYS * 86_400_000) return;

    const timer = window.setTimeout(() => setVisible(true), SHOW_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [hiddenHere]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible]);

  function dismiss() {
    writeState({ dismissedAt: Date.now() });
    setVisible(false);
  }

  function joined() {
    writeState({ joined: true });
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-labelledby="discord-popup-title"
      aria-describedby="discord-popup-desc"
      className="fixed z-40 bottom-4 inset-x-4 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[360px] rounded-2xl border border-foreground/15 bg-background text-foreground shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-500"
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label="Close Discord invite"
        className="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full text-foreground/60 hover:bg-foreground/10 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>

      <div className="p-5 pr-12">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#5865F2] text-white">
            <DiscordLogo className="h-6 w-6" />
          </span>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Community
            </p>
            <h2 id="discord-popup-title" className="font-display text-xl leading-tight">
              Join us on Discord
            </h2>
          </div>
        </div>
        <p id="discord-popup-desc" className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Chat with students, researchers and mentors, get event updates first, and ask your quantum questions.
        </p>
      </div>

      <div className="flex items-center gap-2 px-5 pb-5">
        <a
          href={DISCORD_INVITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={joined}
          className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-[#5865F2] px-4 text-sm font-semibold text-white hover:bg-[#4752C4] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <DiscordLogo className="h-4 w-4" />
          Join the server
        </a>
        <button
          type="button"
          onClick={dismiss}
          className="h-10 rounded-xl px-4 text-sm font-medium text-foreground/70 hover:bg-foreground/5 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Maybe later
        </button>
      </div>
    </aside>
  );
}
