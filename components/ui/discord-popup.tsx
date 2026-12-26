"use client";

import { useEffect, useState, type ComponentType } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight,
  Atom,
  CalendarDays,
  GraduationCap,
  MessageCircleQuestion,
  MessagesSquare,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ShimmerLink } from "@/components/ui/shimmer-link";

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

const BLURPLE = "#5865F2";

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

// ─── Orbiting icons around the logo (inspired by Magic UI "Orbiting Circles") ─
type Orbit = { radius: number; duration: number; reverse?: boolean; icons: ComponentType<{ className?: string }>[] };

const ORBITS: Orbit[] = [
  { radius: 78, duration: 18, icons: [Atom, MessagesSquare, GraduationCap] },
  { radius: 128, duration: 28, reverse: true, icons: [CalendarDays, Users, Sparkles, MessageCircleQuestion] },
];

function OrbitStage() {
  return (
    <div className="relative flex h-full min-h-[240px] w-full items-center justify-center">
      {ORBITS.map(({ radius, duration, reverse, icons }) => {
        const spin = `spin ${duration}s linear infinite${reverse ? " reverse" : ""}`;
        const counter = `spin ${duration}s linear infinite${reverse ? "" : " reverse"}`;
        return (
          <div
            key={radius}
            aria-hidden="true"
            className="absolute rounded-full border border-white/10 motion-reduce:[animation:none!important]"
            style={{ width: radius * 2, height: radius * 2, animation: spin }}
          >
            {icons.map((Icon, i) => {
              const angle = (360 / icons.length) * i;
              return (
                <div
                  key={i}
                  className="absolute left-1/2 top-1/2"
                  style={{ transform: `rotate(${angle}deg) translateY(-${radius}px) rotate(-${angle}deg)` }}
                >
                  <span
                    className="-ml-[18px] -mt-[18px] flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.07] text-white/80 backdrop-blur motion-reduce:[animation:none!important]"
                    style={{ animation: counter }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
              );
            })}
          </div>
        );
      })}

      {/* Pulsing logo core */}
      <div className="relative">
        <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-[28px] motion-reduce:hidden" style={{ backgroundColor: `${BLURPLE}55` }} />
        <span
          className="relative flex h-20 w-20 items-center justify-center rounded-[28px] text-white shadow-[0_0_60px_-5px_rgba(88,101,242,0.9)]"
          style={{ background: `linear-gradient(145deg, #7983F5, ${BLURPLE} 55%, #3C45C7)` }}
        >
          <DiscordLogo className="h-10 w-10" />
        </span>
      </div>
    </div>
  );
}

// ─── Notification feed (inspired by Magic UI "Animated List") ─────────────────
// Illustrates the kinds of things that happen in the server — not live data.
const FEED = [
  { icon: CalendarDays, title: "Event announcements", body: "Hear about upcoming talks first", tint: "#E8A93D" },
  { icon: GraduationCap, title: "Winter School updates", body: "Program news lands here first", tint: "#8B5CF6" },
  { icon: MessageCircleQuestion, title: "Ask anything quantum", body: "Students and mentors help out", tint: "#22C55E" },
  { icon: UserPlus, title: "Meet your peers", body: "Students, researchers and mentors", tint: BLURPLE },
];

function Feed({ active }: { active: boolean }) {
  const reduce = useReducedMotion();
  const [count, setCount] = useState(1);

  useEffect(() => {
    if (!active) return;
    if (reduce) {
      setCount(3);
      return;
    }
    setCount(1);
    const id = window.setInterval(() => setCount((c) => c + 1), 1800);
    return () => window.clearInterval(id);
  }, [active, reduce]);

  // Newest on top; cycle through the feed forever, keep three visible.
  const items = Array.from({ length: Math.min(count, 3) }, (_, i) => {
    const n = count - 1 - i;
    return { key: n, ...FEED[n % FEED.length] };
  });

  return (
    <ul className="relative flex h-[204px] flex-col gap-2 overflow-hidden" aria-label="What you’ll find in the server">
      <AnimatePresence initial={false}>
        {items.map(({ key, icon: Icon, title, body, tint }) => (
          <motion.li
            key={key}
            layout
            initial={{ opacity: 0, scale: 0.92, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 350, damping: 32 }}
            className="flex items-center gap-3 rounded-2xl border border-foreground/10 bg-card p-3 shadow-[0_8px_24px_-16px_rgba(20,20,21,0.35)]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: tint }}>
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{title}</p>
              <p className="truncate text-xs text-muted-foreground">{body}</p>
            </div>
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
          </motion.li>
        ))}
      </AnimatePresence>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-background to-transparent" />
    </ul>
  );
}

// ─── Popup ───────────────────────────────────────────────────────────────────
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
        className="max-h-[92vh] gap-0 overflow-hidden overflow-y-auto rounded-[2rem] border border-white/10 p-0 shadow-[0_40px_120px_-30px_rgba(88,101,242,0.55)] sm:max-w-[860px]"
      >
        <div className="grid sm:grid-cols-[1fr_1.1fr]">
          {/* ── Left: dark stage with orbiting community ── */}
          <div className="relative overflow-hidden bg-[#0B0C1A] px-6 py-8 text-white sm:py-10">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle at 50% 45%, ${BLURPLE}66, transparent 60%)` }} />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.15]"
              style={{ backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.9) 1px, transparent 0)", backgroundSize: "18px 18px", maskImage: "radial-gradient(circle at center, black, transparent 75%)" }}
            />

            <div className="relative flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Community server
            </div>

            <div className="relative -my-2 h-[230px] scale-[0.82] sm:h-[320px] sm:scale-100">
              <OrbitStage />
            </div>

            <p className="relative text-center font-mono text-[11px] uppercase tracking-[0.18em] text-white/50">
              Free · Open to students everywhere
            </p>
          </div>

          {/* ── Right: copy, feed and CTA ── */}
          <div className="relative flex flex-col bg-background px-6 py-8 sm:px-9 sm:py-10">
            <button
              type="button"
              onClick={dismiss}
              aria-label="Close Discord invite"
              className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-foreground/10 text-foreground/60 transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Quantum Nexus Global</p>
            <DialogTitle className="mt-3 font-display text-4xl font-normal leading-[1.02] tracking-tight sm:text-5xl">
              The quantum community,{" "}
              <span className="bg-clip-text text-transparent" style={{ backgroundImage: `linear-gradient(90deg, ${BLURPLE}, #8B5CF6)` }}>
                live.
              </span>
            </DialogTitle>
            <DialogDescription className="mt-3 text-base leading-relaxed text-muted-foreground">
              Join our Discord to talk quantum, ask questions and never miss an event.
            </DialogDescription>

            <div className="mt-6">
              <Feed active={visible} />
            </div>

            <div className="mt-6 flex flex-col gap-2">
              <ShimmerLink
                href={DISCORD_INVITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={joined}
                background={BLURPLE}
                shimmerColor="#ffffff"
                borderRadius="16px"
                className="h-14 w-full gap-2.5 text-base font-semibold shadow-lg shadow-[#5865F2]/30"
              >
                <DiscordLogo className="h-5 w-5" />
                Join the Discord server
                <ArrowUpRight className="h-4 w-4" />
              </ShimmerLink>
              <button
                type="button"
                onClick={dismiss}
                className="h-11 rounded-2xl text-sm font-medium text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Maybe later
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
