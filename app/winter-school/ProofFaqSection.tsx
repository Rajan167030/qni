"use client";

import { useState } from "react";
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
import type { WinterSchoolRegistrationAvailability } from "./registration-state";

type TeammateKey = keyof typeof passportTeammates;

const teammateKeys: TeammateKey[] = ["a", "b"];

interface ProofFaqSectionProps {
  onApplyClick: (triggerEl: HTMLElement | null) => void;
  registrationStatus: WinterSchoolRegistrationAvailability;
}

export function ProofFaqSection({
  onApplyClick,
  registrationStatus,
}: ProofFaqSectionProps) {
  const [activeTeammate, setActiveTeammate] = useState<TeammateKey>("a");
  const record = passportTeammates[activeTeammate];
  const statusLabel = {
    checking: "Status · Checking",
    open: "Status · Applications Open",
    closed: "Status · Applications Closed",
    unavailable: "Status · Unavailable",
  }[registrationStatus];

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
                        Format
                      </dt>
                      <dd className="mt-1 break-words font-mono text-sm text-foreground">
                        Online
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

      {/* Apply Status Card */}
      <section
        id="apply"
        className="relative scroll-mt-28 border-t border-foreground/10 px-4 py-16 sm:px-6 lg:px-12"
      >
        <RailCrosshairs />
        <ScrollReveal className="mx-auto max-w-[1200px]">
          <div className="rounded-3xl border border-foreground/15 bg-card p-8 text-center shadow-xs sm:p-12">
            <DraftBadge className="px-3.5 py-1 text-foreground">
              {statusLabel}
            </DraftBadge>
            <h2
              aria-live="polite"
              className="mt-5 font-display text-3xl leading-tight text-foreground sm:text-4xl"
            >
              {registrationStatus === "open"
                ? "Applications are open."
                : registrationStatus === "closed"
                  ? "Applications are closed."
                  : registrationStatus === "checking"
                    ? "Checking application status..."
                    : "Applications are temporarily unavailable."}
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {registrationStatus === "closed"
                ? "We are not accepting applications at this time. Please check back for future Winter School updates."
                : registrationStatus === "unavailable"
                  ? "We cannot confirm application availability right now, so submissions are temporarily disabled."
                  : "Two-week online program exploring Q4AI & AI4Q. All participants who complete the program receive a certificate."}
            </p>
            <div className="mt-7 flex justify-center">
              {registrationStatus === "open" ? (
                <button
                  type="button"
                  onClick={(e) => onApplyClick(e.currentTarget)}
                  className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-foreground px-7 text-sm font-medium text-background shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <span>Apply for Winter School</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <p
                  role="status"
                  aria-live="polite"
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-foreground/15 bg-background/80 px-6 text-sm font-medium text-muted-foreground"
                >
                  {registrationStatus === "closed"
                    ? "Applications are closed"
                    : registrationStatus === "checking"
                      ? "Checking status..."
                      : "Submissions are disabled"}
                </p>
              )}
            </div>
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
