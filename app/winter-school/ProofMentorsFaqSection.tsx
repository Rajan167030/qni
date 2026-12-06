"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

import {
  DraftBadge,
  RailCrosshairs,
  ScrollReveal,
  SectionFrame,
} from "./SectionFrame";
import { credentialCards, faqs, passportTeammates } from "./data";

type TeammateKey = keyof typeof passportTeammates;

const teammateKeys: TeammateKey[] = ["a", "b"];

export function ProofMentorsFaqSection() {
  const [activeTeammate, setActiveTeammate] = useState<TeammateKey>("a");
  const record = passportTeammates[activeTeammate];

  return (
    <>
      {/* Proof-of-Work */}
      <SectionFrame
        id="proof"
        title="Credentials tied to shipped artifacts."
      >
        <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-3">
          {credentialCards.map((card, idx) => (
            <ScrollReveal key={card.index} delayMs={idx * 70} className="flex h-full min-w-0">
              <article className="flex w-full min-w-0 flex-col justify-between rounded-2xl border border-foreground/12 bg-card p-6 shadow-xs sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {card.index}
                  </span>
                  <DraftBadge className="px-2.5 py-0.5 text-[10px] tracking-[0.14em]">
                    {card.tag}
                  </DraftBadge>
                </div>

                <div>
                  <h3 className="mt-6 font-display text-2xl leading-tight text-foreground">
                    {card.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                    {card.body}
                  </p>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>

        <ScrollReveal delayMs={100}>
          <div className="mt-8 rounded-3xl border border-foreground/15 bg-card p-6 shadow-xs sm:p-10">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
              <div className="min-w-0 text-center lg:text-left">
                <DraftBadge className="px-3 py-1 tracking-[0.14em]">
                  Verification preview
                </DraftBadge>
                <h3 className="mt-4 font-display text-3xl leading-tight text-foreground">
                  QNG Project Passport
                </h3>
                <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground lg:mx-0">
                  Switch teammates to inspect individualized audit records. Example ID only.
                </p>
              </div>

              <article
                className="min-w-0 overflow-hidden rounded-2xl border border-foreground bg-background shadow-md"
                aria-live="polite"
              >
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-foreground/10 bg-foreground/[0.03] px-5 py-3.5">
                  <span className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-foreground">
                    QNG Project Passport
                  </span>
                  <DraftBadge className="px-2.5 py-0.5 text-[10px] tracking-[0.14em]">
                    Sample
                  </DraftBadge>
                </header>

                <div className="space-y-5 p-5 sm:p-6">
                  <dl className="grid gap-4 sm:grid-cols-2">
                    <div className="min-w-0">
                      <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        Verification ID
                      </dt>
                      <dd className="mt-1 break-words font-mono text-sm font-medium text-foreground">
                        QNG-W26-042
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        Mentor
                      </dt>
                      <dd className="mt-1 break-words font-mono text-sm text-foreground">
                        [TBD]
                      </dd>
                    </div>
                    <div className="min-w-0 sm:col-span-2">
                      <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        Project
                      </dt>
                      <dd className="mt-1 break-words text-sm leading-relaxed text-foreground">
                        Fair classical comparison of a quantum kernel on a fixed benchmark.
                      </dd>
                    </div>
                  </dl>

                  <fieldset className="min-w-0 border-t border-foreground/10 pt-5">
                    <legend className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                      Teammate record
                    </legend>

                    <div className="mt-3 inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-foreground/15 bg-foreground/[0.03] p-1">
                      {teammateKeys.map((key) => {
                        const teammate = passportTeammates[key];
                        const isSelected = activeTeammate === key;
                        return (
                          <label key={key} className="cursor-pointer">
                            <input
                              type="radio"
                              name="passport-teammate"
                              value={key}
                              checked={isSelected}
                              onChange={() => setActiveTeammate(key)}
                              className="peer sr-only"
                            />
                            <span
                              className={`inline-flex items-center rounded-lg px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-foreground peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background ${
                                isSelected
                                  ? "bg-foreground text-background shadow-xs"
                                  : "text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              {teammate.label}
                            </span>
                          </label>
                        );
                      })}
                    </div>

                    <div className="mt-4 space-y-3">
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                          Role
                        </p>
                        <p className="mt-1 break-words text-sm font-medium text-foreground">
                          {record.role}
                        </p>
                      </div>

                      <div className="min-w-0">
                        <DraftBadge className="whitespace-normal break-words px-3 py-1 text-[10px] leading-relaxed tracking-[0.06em]">
                          {record.scope}
                        </DraftBadge>
                      </div>

                      <ul className="space-y-2 border-t border-foreground/10 pt-3.5">
                        {record.items.map((item) => (
                          <li
                            key={item}
                            className="flex min-w-0 items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
                          >
                            <span
                              aria-hidden="true"
                              className="mt-2 h-1.5 w-1.5 shrink-0 bg-foreground/60"
                            />
                            <span className="min-w-0 break-words">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </fieldset>
                </div>
              </article>
            </div>
          </div>
        </ScrollReveal>
      </SectionFrame>

      {/* For Mentors & Researchers */}
      <SectionFrame
        id="mentors"
        title="You set the question. QNG runs the scaffolding."
      >
        <div className="rounded-3xl bg-foreground p-7 text-background shadow-xl sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.3fr_0.7fr]">
            <div className="min-w-0 space-y-4 text-center lg:text-left">
              <p className="text-sm leading-relaxed text-background/85 sm:text-base">
                Define the problem and guide the research; QNG handles screening, onboarding,
                bi-weekly syncs, and baseline enforcement.
              </p>

              <p className="border-t border-background/15 pt-4 text-sm leading-relaxed text-background/85">
                Mentors earn a{" "}
                <span className="font-medium text-background">
                  QNG Mentorship Contribution Certificate
                </span>{" "}
                and optional{" "}
                <span className="font-medium text-background">
                  Mentorship &amp; Research Contribution Record
                </span>
                . Schedule: <span className="font-mono text-xs">[TBD]</span>.
              </p>
            </div>

            <div className="flex min-w-0 flex-col items-center gap-3 text-center lg:items-end lg:text-right">
              <Link
                href="/contact"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-background px-6 text-sm font-medium text-foreground shadow-lg transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background focus-visible:ring-offset-2 focus-visible:ring-offset-foreground"
              >
                Submit a Project Charter
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <p className="font-mono text-[11px] leading-relaxed text-background/70">
                Contact · Subject: Project Charter
              </p>
            </div>
          </div>
        </div>
      </SectionFrame>

      {/* Apply Status Card */}
      <section
        id="apply"
        className="relative scroll-mt-28 border-t border-foreground/10 px-4 py-16 sm:px-6 lg:px-12"
      >
        <RailCrosshairs />
        <ScrollReveal className="mx-auto max-w-[1200px]">
          <div className="rounded-3xl border border-foreground/15 bg-card p-8 text-center shadow-xs sm:p-12">
            <DraftBadge className="px-3.5 py-1 text-foreground">
              Status · Opening Soon
            </DraftBadge>
            <h2 className="mt-5 font-display text-3xl leading-tight text-foreground sm:text-4xl">
              Student applications are opening soon.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Dates, cohort size, and any fees will be posted here once published.
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* FAQ */}
      <SectionFrame
        id="faq"
        title="Selection, judging, and credit."
      >
        <div className="mx-auto max-w-3xl rounded-3xl border border-foreground/12 bg-card px-6 py-2 shadow-xs sm:px-8">
          <Accordion
            type="single"
            collapsible
            className="divide-y divide-foreground/10"
          >
            {faqs.map((item, idx) => (
              <AccordionItem
                key={item.q}
                value={`faq-${idx}`}
                className="border-b-0"
              >
                <AccordionTrigger className="py-5 text-left font-display text-xl leading-snug text-foreground hover:text-foreground/80 hover:no-underline sm:text-2xl">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="pb-5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </SectionFrame>
    </>
  );
}
