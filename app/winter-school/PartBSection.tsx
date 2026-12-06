"use client";

import { CheckSquare } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DraftBadge, ScrollReveal, SectionFrame } from "./SectionFrame";
import { charterFields, submissionGate } from "./data";

const cadenceItems = [
  "Bi-weekly progress meetings with QNG Project Coordinators.",
  "Midpoint review gate.",
  "Final review gate before reproducibility check.",
] as const;

export function PartBSection() {
  return (
    <SectionFrame
      id="winternship"
      title="Scoped charters, verified output."
    >
      <div className="space-y-8">
        {/* A. High-Contrast Quality Rule Callout */}
        <ScrollReveal>
          <div className="rounded-3xl bg-foreground px-6 py-10 text-center text-background shadow-lg sm:px-10 sm:py-12">
            <DraftBadge variant="inverted" className="px-3.5 py-1 tracking-[0.18em]">
              The QNG Quality Rule
            </DraftBadge>
            <blockquote className="mx-auto mt-5 max-w-4xl font-display text-2xl leading-[1.16] sm:text-4xl lg:text-[42px]">
              “Every QML project must answer: What is the classical comparison? A quantum model is not
              automatically useful because it is quantum.”
            </blockquote>
          </div>
        </ScrollReveal>

        {/* B. Geometrically Balanced Cadence + 9-Field Charter Grid */}
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          <ScrollReveal className="flex h-full min-w-0 lg:col-span-5">
            <div className="flex w-full min-w-0 flex-col justify-between rounded-3xl border border-foreground/12 bg-card p-6 shadow-xs sm:p-8">
              <div>
                <DraftBadge className="px-3 py-1 tracking-[0.14em]">
                  Duration &amp; cadence
                </DraftBadge>
                <h3 className="mt-4 font-display text-3xl leading-tight text-foreground">
                  3 months · 12 weeks
                </h3>
                <ul className="mt-6 space-y-3">
                  {cadenceItems.map((item, index) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 text-sm leading-relaxed text-muted-foreground"
                    >
                      <span className="mt-0.5 shrink-0 font-mono text-[11px] text-foreground/60">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="mt-8 border-t border-foreground/10 pt-4 font-mono text-xs text-muted-foreground">
                Charters, mentors &amp; dates remain <span className="text-foreground">[TBD]</span> until launch.
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal delayMs={90} className="flex h-full min-w-0 lg:col-span-7">
            <div className="flex w-full min-w-0 flex-col rounded-3xl border border-foreground/12 bg-card p-6 shadow-xs sm:p-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-2xl text-foreground">Sample project charter</h3>
                <DraftBadge className="px-3 py-1 tracking-[0.14em]">
                  Format preview
                </DraftBadge>
              </div>

              <Tabs defaultValue="title" className="flex flex-1 flex-col gap-0">
                <TabsList className="flex h-auto w-full flex-wrap justify-center gap-2 rounded-none bg-transparent p-0 sm:grid sm:grid-cols-3">
                  {charterFields.map((field, index) => (
                    <TabsTrigger
                      key={field.id}
                      value={field.id}
                      className="h-auto w-auto max-w-full justify-start whitespace-normal rounded-xl border border-foreground/15 bg-background px-3 py-2 text-left font-mono text-[11px] text-muted-foreground shadow-none transition-colors focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:border-foreground data-[state=active]:bg-foreground data-[state=active]:text-background sm:w-full"
                    >
                      {String(index + 1).padStart(2, "0")} {field.label.split(" (")[0]}
                    </TabsTrigger>
                  ))}
                </TabsList>

                {charterFields.map((field, index) => (
                  <TabsContent
                    key={field.id}
                    value={field.id}
                    className="mt-5 min-w-0 flex-1 rounded-2xl border border-foreground/10 bg-background p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-foreground/10 pb-3">
                      <span className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
                        {field.label}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {String(index + 1).padStart(2, "0")} / 09
                      </span>
                    </div>
                    <p className="mt-3 text-base leading-relaxed text-foreground">{field.body}</p>
                  </TabsContent>
                ))}
              </Tabs>
            </div>
          </ScrollReveal>
        </div>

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
