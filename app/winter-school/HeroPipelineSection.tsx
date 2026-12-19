"use client";

import { ArrowRight, Check } from "lucide-react";
import { InteractiveGrid } from "./InteractiveGrid";
import { ScrollReveal, SectionFrame } from "./SectionFrame";
import { pipelineSteps } from "./data";
import type { WinterSchoolRegistrationAvailability } from "./registration-state";

const PROGRAM_HIGHLIGHTS = [
  "Expert-led lectures",
  "Hands-on coding sessions",
  "Quantum for AI (Q4AI)",
  "AI for Quantum (AI4Q)",
  "Networking with researchers and fellow learners",
  "Opportunity to apply for a subsequent 2-month Research Winternship",
] as const;

interface HeroPipelineSectionProps {
  onApplyClick: (triggerEl: HTMLElement | null) => void;
  registrationStatus: WinterSchoolRegistrationAvailability;
}

/**
 * Hero stage over the interactive 3D grid + 2-stage pipeline overview.
 */
export function HeroPipelineSection({
  onApplyClick,
  registrationStatus,
}: HeroPipelineSectionProps) {
  const statusLabel = {
    checking: "Checking application status",
    open: "Applications Open",
    closed: "Applications Closed",
    unavailable: "Registration status unavailable",
  }[registrationStatus];
  return (
    <>
      <section
        aria-labelledby="winter-school-hero-heading"
        className="px-4 pb-8 pt-2 sm:px-6 sm:pt-4 lg:px-12 lg:pb-12 lg:pt-5"
      >
        <div className="relative mx-auto max-w-[1200px] overflow-hidden rounded-3xl border border-foreground/12 bg-card/85 px-4 py-7 text-center text-foreground shadow-[0_24px_64px_-32px_rgba(20,20,21,0.12)] sm:px-10 sm:py-10 lg:px-14 lg:py-11">
          <InteractiveGrid />
          {/* Subtle orbital geometry behind the title */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div className="absolute left-1/2 top-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-foreground/[0.07] sm:h-[480px] sm:w-[480px] lg:h-[580px] lg:w-[580px]" />
            <div className="absolute left-1/2 top-1/2 h-[190px] w-[190px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-foreground/[0.08] sm:h-[300px] sm:w-[300px] lg:h-[380px] lg:w-[380px]" />
          </div>

          <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center">
            {/* Autonomous spinning conic-gradient border with smooth rounded radius */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="relative inline-flex overflow-hidden rounded-2xl bg-foreground/15 p-[1.5px] shadow-xs">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  <span
                    className="border-beam-spin-el h-[360px] w-[360px] shrink-0 bg-[conic-gradient(from_90deg_at_50%_50%,transparent_0%,transparent_72%,#141415_100%)]"
                    style={{ animation: "border-beam-spin 3s linear infinite" }}
                  />
                </span>
                <span className="relative z-10 inline-flex items-center justify-center rounded-[14.5px] bg-white px-4 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-foreground">
                  {statusLabel}
                </span>
              </div>
            </div>

            <h1
              id="winter-school-hero-heading"
              style={{
                textShadow:
                  "0 1px 0 rgba(255, 255, 255, 0.8), 0 12px 30px rgba(20, 20, 21, 0.14), 0 3px 8px rgba(20, 20, 21, 0.07)",
              }}
              className="mt-4 font-display text-4xl leading-[1.02] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
            >
              QuantumXAI
            </h1>

            <p className="mt-2 text-base font-medium leading-snug text-foreground sm:text-xl">
              Winter School | Quantum for AI (Q4AI) &amp; AI for Quantum (AI4Q)
            </p>

            <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground sm:text-xs">
              Organized by Quantum Nexus Global (QNG)
            </p>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              A two-week intensive learning program featuring expert-led lectures,
              interactive sessions, and hands-on practical activities exploring
              the intersection of Quantum Computing and Artificial Intelligence.
            </p>

            <div className="mt-5 flex w-full items-center justify-center sm:w-auto">
              {registrationStatus === "open" ? (
                <button
                  type="button"
                  onClick={(e) => onApplyClick(e.currentTarget)}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-foreground px-7 text-sm font-medium text-background shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:h-12 sm:w-auto"
                >
                  <span>Apply for Winter School</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <p
                  role="status"
                  aria-live="polite"
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-foreground/15 bg-background/80 px-6 text-sm font-medium text-muted-foreground sm:w-auto"
                >
                  {registrationStatus === "closed"
                    ? "Applications are closed"
                    : registrationStatus === "checking"
                      ? "Checking application status..."
                      : "Applications are temporarily unavailable"}
                </p>
              )}
            </div>

            <div className="mt-6 w-full max-w-3xl rounded-2xl border border-foreground/12 bg-background/85 p-4 text-left sm:p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-muted-foreground">
                Program highlights:
              </p>
              <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
                {PROGRAM_HIGHLIGHTS.map((highlight) => (
                  <li
                    key={highlight}
                    className="flex items-start gap-2 text-xs leading-relaxed text-foreground sm:text-sm"
                  >
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground/75"
                      aria-hidden="true"
                    />
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <SectionFrame
        id="overview"
        title="Learn, qualify, build, then verify."
      >
        <ol className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pipelineSteps.map((item, idx) => (
            <li key={item.step} className="flex min-w-0">
              <ScrollReveal
                delayMs={idx * 70}
                className="flex w-full min-w-0 flex-col justify-between rounded-2xl border border-foreground/12 bg-card p-6 shadow-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="rounded-lg bg-foreground/5 px-2.5 py-1 font-mono text-xs font-medium text-foreground">
                    {item.step}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-px flex-1 bg-foreground/10"
                  />
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    {item.stage}
                  </span>
                </div>

                <div>
                  <h3 className="mt-6 font-display text-2xl leading-tight text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                    {item.body}
                  </p>
                </div>
              </ScrollReveal>
            </li>
          ))}
        </ol>
      </SectionFrame>
    </>
  );
}
