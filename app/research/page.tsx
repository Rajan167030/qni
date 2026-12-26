import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Mail, MousePointer2, Plus } from "lucide-react";
import { Navigation } from "@/components/landing/navigation";
import { BorderBeam } from "@/components/ui/border-beam";
import { ShimmerLink } from "@/components/ui/shimmer-link";
import { ScrollReveal } from "@/app/winter-school/SectionFrame";
import { QuantumKnot } from "./QuantumKnot";
import { ResearchGlobe } from "./ResearchGlobe";
import { QuestionCards } from "./QuestionCards";
import { ReproducibilityBeam } from "./ReproducibilityBeam";

const CONTACT_EMAIL = "programs@quantumnexusglobal.org";
const IDEA_MAILTO = `mailto:${CONTACT_EMAIL}?subject=QNG%20research%20idea`;

const STEPS = [
  {
    status: "Now",
    title: "Quantum × AI Winter School",
    lead: "Our first Winter School brings learners together online to explore how quantum computing and AI can inform each other.",
    facts: [
      ["Format", "Online"],
      ["Duration", "2 weeks"],
      ["Includes", "Expert lectures + hands-on coding"],
      ["You receive", "Certificate of Completion"],
    ],
    listLabel: "What you’ll learn",
    list: [
      "Quantum computing essentials",
      "Classical ML essentials",
      "Quantum feature maps",
      "Variational circuits & QNNs",
      "Quantum kernels",
      "Noise & hardware realism",
      "Fair classical baselines",
    ],
    link: { href: "/winter-school", label: "View program & apply" },
  },
  {
    status: "Next",
    title: "Research Winternship",
    lead: "A two-month research program. Selected participants tackle a focused question, compare their method with a baseline and document the work so someone else can repeat it.",
    facts: [
      ["Format", "Online"],
      ["Duration", "2 months"],
      ["Entry", "Merit-based technical assessment"],
      ["Check-ins", "Bi-weekly syncs & review gates"],
    ],
    listLabel: "What you’ll deliver",
    list: [
      "Clean GitHub repo",
      "Tuned classical baselines",
      "arXiv-style preprint",
      "Reproducibility docs",
      "Demo Day presentation",
    ],
    link: { href: "/winter-school", label: "See the selection process" },
  },
] as const;

const DOUBTS = [
  {
    q: "Do I need to be at a university to take part?",
    a: "No. Our vision is a lab open to people whether or not they belong to a university. Each program page lists its own requirements.",
  },
  {
    q: "Does finishing the Winter School guarantee a Winternship spot?",
    a: "No. Winter School participants get priority consideration, but selection is merit-based and project-specific.",
  },
  {
    q: "Are both programs online?",
    a: "Yes. The Winter School and the Research Winternship both run online, so you can join from anywhere.",
  },
  {
    q: "What do I get at the end?",
    a: "Winter School: a Certificate of Completion. Winternship: an individual Verified Contribution Record of your code and experiments, and a recommendation letter based on your performance (never automatic).",
  },
] as const;

const OPEN_STANDARD = [
  "Code, data and assumptions published alongside every result",
  "Step-by-step instructions to reproduce each figure",
  "An honest account of what didn’t work",
  "Clear limits on where the conclusions stop",
  "Credit for who contributed to each part of the project",
] as const;

function Eyebrow({ index, children }: { index?: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-3 font-mono text-sm text-muted-foreground">
      <span className="h-px w-8 bg-foreground/30" />
      {index && <span className="text-foreground">{index}</span>}
      {children}
    </span>
  );
}

function GridLines() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden opacity-30">
      {Array.from({ length: 7 }, (_, i) => (
        <div key={`h${i}`} className="absolute inset-x-0 h-px bg-foreground/10" style={{ top: `${12.5 * (i + 1)}%` }} />
      ))}
      {Array.from({ length: 11 }, (_, i) => (
        <div key={`v${i}`} className="absolute inset-y-0 w-px bg-foreground/10" style={{ left: `${8.33 * (i + 1)}%` }} />
      ))}
    </div>
  );
}

export default function ResearchPage() {
  return (
    <main className="relative min-h-screen overflow-x-clip noise-overlay">
      <Navigation />

      {/* ───────── Hero: text + interactive globe ───────── */}
      <section id="vision" className="relative overflow-hidden">
        <GridLines />
        <div className="relative z-10 mx-auto grid min-h-[92vh] max-w-[1400px] items-center gap-6 px-6 pb-16 pt-32 lg:grid-cols-12 lg:px-12 lg:pt-28">
          <ScrollReveal className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-foreground/15 bg-background/80 px-4 py-1.5 font-mono text-xs uppercase tracking-widest backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Our research vision
            </span>
            <h1 className="mt-8 font-display text-[clamp(3rem,7vw,6.75rem)] leading-[0.92] tracking-tight">
              An open quantum
              <br />
              computing lab
              <br />
              <span className="text-muted-foreground">for the world.</span>
            </h1>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-muted-foreground lg:text-xl">
              We envision a nonprofit lab where people around the world can
              investigate quantum computing together, whether or not they belong
              to a university.
            </p>
            <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
              <a
                href="#start"
                className="group inline-flex h-14 items-center justify-center gap-2 rounded-full bg-foreground px-8 text-base font-medium text-background transition-colors hover:bg-foreground/90"
              >
                Where we’re starting
                <ArrowDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
              </a>
              <a
                href="#questions"
                className="inline-flex h-14 items-center justify-center rounded-full border border-foreground/20 bg-background/60 px-8 text-base font-medium backdrop-blur transition-colors hover:bg-foreground/5"
              >
                Explore research questions
              </a>
            </div>
          </ScrollReveal>

          <div className="relative mx-auto aspect-square w-full max-w-[560px] lg:col-span-5 lg:max-w-none">
            <div aria-hidden="true" className="absolute inset-[8%] rounded-full border border-dashed border-foreground/10" />
            <ResearchGlobe className="max-w-none" />
            <span className="pointer-events-none absolute bottom-[6%] left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-foreground/10 bg-background/80 px-3 py-1 font-mono text-[11px] text-muted-foreground backdrop-blur">
              <MousePointer2 className="h-3 w-3" />
              Drag to spin
            </span>
          </div>
        </div>

        <div className="relative z-10 border-t border-foreground/10 bg-background/70 backdrop-blur-sm">
          <div className="mx-auto grid max-w-[1400px] grid-cols-3 divide-x divide-foreground/10 px-6 lg:px-12">
            {[
              ["Nonprofit", "Model"],
              ["Open", "Science"],
              ["Global", "& online"],
            ].map(([a, b]) => (
              <div key={a} className="py-6 pl-4 first:pl-0 sm:pl-8">
                <p className="font-display text-2xl sm:text-3xl">{a}</p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── 01 Where we are: two program cards + doubts ───────── */}
      <section id="start" className="relative scroll-mt-20 border-t border-foreground/10 py-24 lg:py-32">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
          <ScrollReveal className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div>
              <Eyebrow index="01">Where we are today</Eyebrow>
              <h2 className="mt-6 font-display text-5xl leading-[0.95] tracking-tight lg:text-6xl">
                Starting with
                <br />
                <span className="text-muted-foreground">education.</span>
              </h2>
            </div>
            <p className="max-w-md text-lg leading-relaxed text-muted-foreground">
              Two steps: learn the foundations in the Winter School, then apply
              them to a real research question in the Winternship.
            </p>
          </ScrollReveal>

          <div className="relative mt-16 grid gap-6 lg:grid-cols-2">
            {/* connector arrow between the cards on desktop */}
            <span aria-hidden="true" className="absolute left-1/2 top-1/2 z-20 hidden h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-foreground/15 bg-background shadow-sm lg:flex">
              <ArrowRight className="h-5 w-5" />
            </span>

            {STEPS.map((step, i) => {
              const isNow = i === 0;
              return (
                <ScrollReveal key={step.title} delayMs={i * 120} className="h-full">
                  <article
                    className={`relative flex h-full flex-col overflow-hidden rounded-3xl border p-8 lg:p-10 ${
                      isNow ? "border-foreground/15 bg-card shadow-[0_30px_70px_-40px_rgba(20,20,21,0.35)]" : "border-dashed border-foreground/20 bg-background/50"
                    }`}
                  >
                    {isNow && <BorderBeam size={140} duration={8} colorFrom="#141415" colorTo="#8B5CF6" borderWidth={1.5} />}

                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm text-muted-foreground">Step 0{i + 1}</span>
                      <span
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-xs uppercase tracking-widest ${
                          isNow ? "bg-foreground text-background" : "border border-foreground/20"
                        }`}
                      >
                        {isNow && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
                        {step.status}
                      </span>
                    </div>

                    <h3 className="mt-8 font-display text-4xl leading-tight">{step.title}</h3>
                    <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{step.lead}</p>

                    <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/10">
                      {step.facts.map(([k, v]) => (
                        <div key={k} className="bg-card p-4">
                          <dt className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{k}</dt>
                          <dd className="mt-1.5 text-sm font-medium leading-snug">{v}</dd>
                        </div>
                      ))}
                    </dl>

                    <p className="mt-8 font-mono text-xs uppercase tracking-widest text-muted-foreground">{step.listLabel}</p>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {step.list.map((item) => (
                        <li key={item} className="rounded-full border border-foreground/12 bg-background px-3 py-1.5 text-sm">
                          {item}
                        </li>
                      ))}
                    </ul>

                    <Link
                      href={step.link.href}
                      className="group mt-auto inline-flex items-center gap-2 self-start border-b border-foreground pb-1 pt-10 text-sm font-medium"
                    >
                      {step.link.label}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </article>
                </ScrollReveal>
              );
            })}
          </div>

          {/* Common doubts */}
          <ScrollReveal className="mt-20 grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Common doubts</p>
              <h3 className="mt-3 font-display text-3xl lg:text-4xl">Before you apply</h3>
            </div>
            <div className="divide-y divide-foreground/10 border-y border-foreground/10 lg:col-span-8">
              {DOUBTS.map((d) => (
                <details key={d.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-medium [&::-webkit-details-marker]:hidden">
                    {d.q}
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-foreground/15 transition-transform duration-300 group-open:rotate-45 group-open:bg-foreground group-open:text-background">
                      <Plus className="h-4 w-4" />
                    </span>
                  </summary>
                  <p className="max-w-2xl pb-6 leading-relaxed text-muted-foreground">{d.a}</p>
                </details>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ───────── 02 Research questions (glowing cards) ───────── */}
      <section id="questions" className="relative scroll-mt-20 border-t border-foreground/10 py-24 lg:py-32">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
          <ScrollReveal className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div>
              <Eyebrow index="02">Looking ahead</Eyebrow>
              <h2 className="mt-6 font-display text-5xl leading-[0.95] tracking-tight lg:text-6xl">
                Questions we’d like
                <br />
                <span className="text-muted-foreground">to explore.</span>
              </h2>
            </div>
            <p className="max-w-md text-lg leading-relaxed text-muted-foreground">
              These examples illustrate possible directions for the lab.
              They’re ideas for future projects.
            </p>
          </ScrollReveal>
          <ScrollReveal className="mt-16">
            <QuestionCards />
          </ScrollReveal>
        </div>
      </section>

      {/* ───────── 03 Open science (animated beam) ───────── */}
      <section className="relative border-t border-foreground/10 py-24 lg:py-32">
        <div className="mx-auto grid max-w-[1400px] items-center gap-16 px-6 lg:grid-cols-12 lg:px-12">
          <ScrollReveal className="lg:col-span-6">
            <Eyebrow index="03">Open science</Eyebrow>
            <h2 className="mt-6 font-display text-5xl leading-[0.95] tracking-tight lg:text-6xl">
              What “open”
              <br />
              <span className="text-muted-foreground">means to us.</span>
            </h2>
            <blockquote className="mt-8 font-display text-2xl leading-snug lg:text-3xl">
              “Someone else should be able to check the work.”
            </blockquote>
            <ul className="mt-8 space-y-4">
              {OPEN_STANDARD.map((item) => (
                <li key={item} className="flex items-start gap-4">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-lg leading-snug">{item}</span>
                </li>
              ))}
            </ul>
          </ScrollReveal>
          <ScrollReveal delayMs={120} className="lg:col-span-6">
            <ReproducibilityBeam />
            <p className="mt-4 text-center font-mono text-xs text-muted-foreground">
              Every input published → one result anyone can reproduce
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* ───────── CTA ───────── */}
      <section className="relative border-t border-foreground/10 py-24 lg:py-32">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
          <ScrollReveal>
            <div className="relative overflow-hidden rounded-3xl border border-foreground/20 bg-background/60 shadow-2xl backdrop-blur-2xl">
              <BorderBeam size={220} duration={12} colorFrom="#141415" colorTo="#8B5CF6" />
              <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-foreground/10 blur-[120px]" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -right-40 w-[560px] opacity-40">
                <QuantumKnot className="h-auto w-full motion-safe:animate-[spin_180s_linear_infinite]" />
              </div>

              <div className="relative z-10 grid gap-12 px-8 py-16 lg:grid-cols-12 lg:items-end lg:px-20 lg:py-24">
                <div className="lg:col-span-8">
                  <span className="inline-flex items-center rounded-full border border-foreground/20 bg-foreground/5 px-4 py-1.5 font-mono text-xs uppercase tracking-widest">
                    Get in touch
                  </span>
                  <h2 className="mt-8 font-display text-4xl leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
                    What would
                    <br />
                    <span className="text-muted-foreground">you investigate?</span>
                  </h2>
                  <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
                    Help shape the lab’s direction. Send us a research question,
                    tell us why it matters and suggest a first experiment that a
                    small team could run.
                  </p>
                </div>
                <div className="flex flex-col gap-4 lg:col-span-4 lg:items-end">
                  <ShimmerLink href={IDEA_MAILTO} className="h-14 gap-2 px-8 text-base font-medium">
                    Share a research idea
                    <ArrowUpRight className="h-4 w-4" />
                  </ShimmerLink>
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="inline-flex items-center justify-center gap-2 font-mono text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Mail className="h-4 w-4" />
                    {CONTACT_EMAIL}
                  </a>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </main>
  );
}
