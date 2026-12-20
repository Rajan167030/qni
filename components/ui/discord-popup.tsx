"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Check, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

/**
 * Discord invite popup, shown site-wide (except admin pages).
 *
 * Set the invite link here. While it is empty the popup never renders.
 */
export const DISCORD_INVITE_URL = "https://discord.gg/z7NbtCn8h";

const STORAGE_KEY = "qng_discord_popup";
const SHOW_AFTER_MS = 2000;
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

const PERKS = [
  "Talk to students, researchers and mentors",
  "Hear about events and Winter School updates first",
  "Get help with your quantum questions",
];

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

  function dismiss() {
    writeState({ dismissedAt: Date.now() });
    setVisible(false);
  }

  function joined() {
    writeState({ joined: true });
    setVisible(false);
  }

  return (
    <Dialog open={visible} onOpenChange={(open) => !open && dismiss()}>
      <DialogContent
        showCloseButton={false}
        className="gap-0 overflow-hidden rounded-3xl border-0 p-0 sm:max-w-2xl"
      >
        {/* Banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#5865F2] via-[#4752C4] to-[#2B2F8F] px-6 pt-10 pb-9 text-white sm:px-10 sm:pt-12 sm:pb-11">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.9) 1px, transparent 0)",
              backgroundSize: "22px 22px",
            }}
          />
          <DiscordLogo className="pointer-events-none absolute -right-10 -bottom-12 h-56 w-56 text-white/10 sm:h-72 sm:w-72" />

          <button
            type="button"
            onClick={dismiss}
            aria-label="Close Discord invite"
            className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="relative">
            <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-[#5865F2] shadow-lg sm:h-20 sm:w-20">
              <DiscordLogo className="h-9 w-9 sm:h-11 sm:w-11" />
            </span>
            <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.2em] text-white/75">
              Quantum Nexus Global · Community
            </p>
            <DialogTitle className="mt-2 font-display text-4xl font-normal leading-[1.05] sm:text-5xl">
              Join us on Discord
            </DialogTitle>
            <DialogDescription className="mt-3 max-w-md text-base leading-relaxed text-white/85 sm:text-lg">
              The quantum community, live. Free and open to students everywhere.
            </DialogDescription>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-7 sm:px-10 sm:py-8">
          <ul className="space-y-3">
            {PERKS.map((perk) => (
              <li key={perk} className="flex items-start gap-3 text-sm text-foreground/85 sm:text-base">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#5865F2]" aria-hidden="true" />
                <span>{perk}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href={DISCORD_INVITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={joined}
              className="inline-flex h-14 flex-1 items-center justify-center gap-2.5 rounded-2xl bg-[#5865F2] px-6 text-base font-semibold text-white shadow-lg shadow-[#5865F2]/30 hover:bg-[#4752C4] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <DiscordLogo className="h-5 w-5" />
              Join the Discord server
            </a>
            <button
              type="button"
              onClick={dismiss}
              className="h-12 rounded-2xl px-5 text-sm font-medium text-foreground/60 hover:bg-foreground/5 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Maybe later
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
