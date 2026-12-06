"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { DraftBadge, ScrollReveal, SectionFrame } from "./SectionFrame";
import { curriculumPhases } from "./data";

export function PartASection() {
  return (
    <SectionFrame
      id="winter-school"
      title="Ten modules, three phases."
    >
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
        {/* Left Column — Curriculum Panel */}
        <ScrollReveal className="flex h-full min-w-0">
          <div className="flex w-full min-w-0 flex-col rounded-3xl border border-foreground/12 bg-card p-6 shadow-xs sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/10 pb-5">
              <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
                Curriculum
              </h3>
              <DraftBadge className="px-3 py-1 tracking-[0.12em]">
                10 Modules · 3 Phases
              </DraftBadge>
            </div>

            <Accordion
              type="multiple"
              defaultValue={["phase-1"]}
              className="mt-2 divide-y divide-foreground/10"
            >
              {curriculumPhases.map((phase) => {
                const firstModule = phase.modules[0]?.n ?? "01";
                const lastModule =
                  phase.modules[phase.modules.length - 1]?.n ?? firstModule;

                return (
                  <AccordionItem
                    key={phase.id}
                    value={phase.id}
                    className="border-b-0"
                  >
                    <AccordionTrigger className="items-center py-5 hover:no-underline [&[data-state=open]]:pb-3">
                      <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-2 pr-1">
                        <span className="flex min-w-0 items-center gap-3">
                          <span className="shrink-0 rounded-lg bg-foreground/5 px-2 py-0.5 font-mono text-xs text-foreground">
                            {phase.index}
                          </span>
                          <span className="font-display text-2xl leading-tight text-foreground">
                            {phase.title}
                          </span>
                        </span>
                        <DraftBadge className="px-2.5 py-0.5 text-[10px] whitespace-nowrap">
                          Modules {firstModule}–{lastModule}
                        </DraftBadge>
                      </span>
                    </AccordionTrigger>

                    <AccordionContent className="pb-2">
                      <ol className="space-y-3 pt-2 pb-3">
                        {phase.modules.map((mod) => (
                          <li
                            key={mod.n}
                            className="flex min-w-0 items-start gap-3.5 rounded-xl border border-foreground/8 bg-background/80 p-3.5"
                          >
                            <span className="mt-0.5 shrink-0 rounded-md bg-foreground/5 px-2 py-0.5 font-mono text-[11px] font-medium text-foreground">
                              {mod.n}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium leading-snug text-foreground">
                                {mod.title}
                              </p>
                              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                                {mod.detail}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </div>
        </ScrollReveal>

        {/* Right Column — Credential Tiers Panel */}
        <ScrollReveal delayMs={90} className="flex h-full min-w-0">
          <div className="flex w-full min-w-0 flex-col justify-between rounded-3xl border border-foreground/12 bg-card p-6 shadow-xs sm:p-8">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
                Credential Tiers
              </p>
              <h3 className="mt-2 font-display text-3xl leading-tight text-foreground">
                What Part A certifies.
              </h3>
            </div>

            <div className="mt-6 flex flex-1 flex-col justify-between gap-4">
              <article className="rounded-2xl border border-foreground/12 bg-background p-5 sm:p-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                  Attendance route
                </p>
                <h4 className="mt-2 font-display text-2xl leading-tight text-foreground">
                  Certificate of Participation
                </h4>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Attendance only. Does not certify labs, assessments, or research output.
                </p>
              </article>

              <article className="flex flex-1 flex-col justify-between rounded-2xl border border-foreground bg-foreground p-5 text-background shadow-md sm:p-6">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-background/70">
                    Labs &amp; assessments
                  </p>
                  <h4 className="mt-2 font-display text-2xl leading-tight text-background">
                    Certificate of Completion
                    <span className="mt-1 block text-lg text-background/70">
                      + optional distinction
                    </span>
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-background/85">
                    Requires completed labs and assessments.
                  </p>
                </div>

                <p className="mt-4 border-t border-background/20 pt-4 text-sm leading-relaxed text-background/95">
                  Supports Winternship selection—never guarantees a project slot.
                </p>
              </article>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </SectionFrame>
  );
}
