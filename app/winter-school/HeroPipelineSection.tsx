import { ArrowRight } from "lucide-react";
import { InteractiveGrid } from "./InteractiveGrid";
import { ScrollReveal, SectionFrame } from "./SectionFrame";
import { pipelineSteps } from "./data";

/**
 * Hero stage over the interactive 3D grid + 2-stage pipeline overview.
 */
export function HeroPipelineSection() {
  return (
    <>
      <section
        aria-labelledby="winter-school-hero-heading"
        className="px-4 pb-12 pt-8 sm:px-6 lg:px-12 lg:pb-16 lg:pt-10"
      >
        <div className="relative mx-auto max-w-[1200px] overflow-hidden rounded-3xl border border-foreground/12 bg-card/85 px-6 py-14 text-center text-foreground shadow-[0_24px_64px_-32px_rgba(20,20,21,0.12)] sm:px-12 sm:py-20 lg:px-16 lg:py-24">
          <InteractiveGrid />
          {/* Subtle orbital geometry behind the title */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div className="absolute left-1/2 top-1/2 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-foreground/[0.07] sm:h-[500px] sm:w-[500px] lg:h-[620px] lg:w-[620px]" />
            <div className="absolute left-1/2 top-1/2 h-[200px] w-[200px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-foreground/[0.08] sm:h-[320px] sm:w-[320px] lg:h-[400px] lg:w-[400px]" />
          </div>

          <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center">
            {/* Autonomous spinning conic-gradient border with smooth rounded radius */}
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
              <span className="relative z-10 inline-flex items-center justify-center rounded-[14.5px] bg-white px-5 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-foreground">
                Applications Opening Soon
              </span>
            </div>

            <h1
              id="winter-school-hero-heading"
              style={{
                textShadow:
                  "0 1px 0 rgba(255, 255, 255, 0.8), 0 12px 30px rgba(20, 20, 21, 0.14), 0 3px 8px rgba(20, 20, 21, 0.07)",
              }}
              className="mt-7 font-display text-4xl leading-[1.03] tracking-tight text-foreground sm:text-6xl lg:text-7xl"
            >
              QNG QML Winter School &amp; Winternship
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-xl">
              Master QML fundamentals, benchmark fairly against classical baselines, and ship verified, reproducible research over 3 months.
            </p>

            <div className="mt-9 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
              <a
                href="#apply"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-foreground px-7 text-sm font-medium text-background shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto"
              >
                <span>Apply for Winter School</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>

              <a
                href="#mentors"
                className="inline-flex h-12 w-full items-center justify-center rounded-xl border border-foreground/20 bg-white px-7 text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto"
              >
                Propose a Project / Mentor
              </a>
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
