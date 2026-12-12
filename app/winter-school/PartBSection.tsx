"use client";

import { CheckSquare } from "lucide-react";
import { DraftBadge, ScrollReveal, SectionFrame } from "./SectionFrame";
import { submissionGate } from "./data";

const cadenceItems = [
  "Bi-weekly progress meetings with QNG Project Coordinators.",
  "Midpoint review gate.",
  "Final review gate before reproducibility check.",
] as const;

export function PartBSection() {
  return (
    <SectionFrame
      id="winternship"
      title="Scoped research, verified output."
    >
      <div className="space-y-8">
        <ScrollReveal>
          <blockquote className="mx-auto w-fit whitespace-nowrap text-center font-display text-sm leading-tight text-foreground sm:text-xl lg:text-3xl">
            “Quantum models must prove their value.”
          </blockquote>
        </ScrollReveal>

        {/* B. Balanced Duration & Cadence Card */}
        <ScrollReveal delayMs={60}>
          <div className="rounded-3xl border border-foreground/12 bg-card p-6 shadow-xs sm:p-8">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
              <div className="min-w-0 lg:col-span-5">
                <DraftBadge className="px-3 py-1 tracking-[0.14em]">
                  Duration &amp; cadence
                </DraftBadge>
                <h3 className="mt-4 font-display text-3xl leading-tight text-foreground sm:text-4xl">
                  2 months · Online
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  Participants of the QuantumXAI Winter School receive priority consideration; applications are also open to individuals who have not attended the Winter School.
                </p>
              </div>

              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-7">
                {cadenceItems.map((item, index) => (
                  <li
                    key={item}
                    className="flex flex-col justify-between rounded-2xl border border-foreground/10 bg-background p-4 text-sm leading-relaxed text-muted-foreground"
                  >
                    <span className="font-mono text-[11px] text-foreground/60">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="mt-3 text-foreground">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </ScrollReveal>

        {/* C. Mandatory Submission Gate */}
        <ScrollReveal delayMs={120}>
          <div className="rounded-3xl border border-foreground/12 bg-card p-6 shadow-xs sm:p-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
                Mandatory Submission Gate
              </p>
              <h3 className="mt-2 font-display text-3xl text-foreground sm:text-4xl">
                Nothing passes on a slide alone.
              </h3>
            </div>

            <ol className="mt-8 grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {submissionGate.map((item, index) => (
                <li
                  key={item.id}
                  className={`flex min-w-0 flex-col justify-between rounded-2xl border border-foreground/12 bg-background p-5 ${
                    index === submissionGate.length - 1 ? "sm:col-span-2 lg:col-span-1" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                      Gate {String(index + 1).padStart(2, "0")}
                    </span>
                    <CheckSquare
                      className="h-4 w-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <h4 className="mt-4 text-sm font-medium leading-snug text-foreground">
                      {item.title}
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </ScrollReveal>
      </div>
    </SectionFrame>
  );
}
