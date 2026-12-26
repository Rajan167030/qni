"use client";

import { Atom, BrainCircuit, Cpu } from "lucide-react";
import { GlowingEffect } from "@/components/ui/glowing-effect";

const QUESTIONS = [
  {
    icon: BrainCircuit,
    tag: "Q4AI",
    title: "Quantum computing for AI",
    question: "When does a quantum feature map improve classification?",
    body: "Compare it with classical kernels using the same data splits and tuning budget, then test whether any gains survive measurement noise.",
  },
  {
    icon: Cpu,
    tag: "AI4Q",
    title: "AI for quantum systems",
    question: "Can a model trained on past calibration data predict when a qubit’s performance will drift?",
    body: "A useful first test would compare its forecasts with simply using the latest measurement.",
  },
  {
    icon: Atom,
    tag: "SIM",
    title: "Quantum simulation",
    question: "How well can a shallow circuit reproduce the dynamics of a small spin system?",
    body: "Check its predictions against exact calculations as circuit depth and noise change.",
  },
] as const;

/** Research-question cards with Aceternity's cursor-following glowing border. */
export function QuestionCards() {
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {QUESTIONS.map(({ icon: Icon, tag, title, question, body }, i) => (
        <li key={title} className="relative h-full rounded-[1.5rem] border border-foreground/10 p-2 md:rounded-[1.75rem] md:p-2.5">
          <GlowingEffect
            spread={40}
            glow
            disabled={false}
            proximity={64}
            inactiveZone={0.01}
            borderWidth={2}
          />
          <article className="relative flex h-full flex-col overflow-hidden rounded-[1.1rem] border border-foreground/10 bg-card p-7 shadow-[0_1px_0_rgba(255,255,255,0.8)_inset] lg:p-8">
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-foreground/10 bg-background">
                <Icon className="h-5 w-5" />
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                0{i + 1} · {tag}
              </span>
            </div>
            <p className="mt-12 font-mono text-xs uppercase tracking-widest text-muted-foreground">{title}</p>
            <h3 className="mt-3 font-display text-[1.75rem] leading-tight">{question}</h3>
            <div className="mt-auto pt-8">
              <div className="mb-5 h-px w-full bg-gradient-to-r from-foreground/15 to-transparent" />
              <p className="text-sm leading-relaxed text-muted-foreground">
                <span className="font-medium text-foreground">First experiment: </span>
                {body}
              </p>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
