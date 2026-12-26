"use client";

import { forwardRef, useRef, type ReactNode } from "react";
import { Atom, Code2, Database, FileText, ListChecks, Users } from "lucide-react";
import { AnimatedBeam } from "@/components/ui/animated-beam";
import { cn } from "@/lib/utils";

const Node = forwardRef<
  HTMLDivElement,
  { children: ReactNode; label: string; className?: string; labelSide?: "left" | "right" | "bottom" }
>(({ children, label, className, labelSide = "bottom" }, ref) => (
  <div
    className={cn(
      "flex items-center gap-3",
      labelSide === "bottom" && "flex-col gap-2",
      labelSide === "left" && "flex-row-reverse",
    )}
  >
    <div
      ref={ref}
      className={cn(
        "z-10 flex h-12 w-12 items-center justify-center rounded-full border border-foreground/15 bg-card shadow-[0_8px_24px_-12px_rgba(20,20,21,0.35)]",
        className,
      )}
    >
      {children}
    </div>
    <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{label}</span>
  </div>
));
Node.displayName = "Node";

/**
 * Magic UI Animated Beam: the inputs of a study flow into one result that
 * anyone can verify.
 */
export function ReproducibilityBeam() {
  const containerRef = useRef<HTMLDivElement>(null);
  const code = useRef<HTMLDivElement>(null);
  const data = useRef<HTMLDivElement>(null);
  const assumptions = useRef<HTMLDivElement>(null);
  const steps = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const anyone = useRef<HTMLDivElement>(null);

  const beam = { gradientStartColor: "#141415", gradientStopColor: "#8B5CF6", pathColor: "#141415", pathOpacity: 0.12 };

  return (
    <div
      ref={containerRef}
      className="relative flex w-full items-center justify-between overflow-hidden rounded-3xl border border-foreground/10 bg-card/70 px-6 py-10 sm:px-10"
    >
      <div className="flex flex-col gap-7">
        <Node ref={code} label="Code" labelSide="right"><Code2 className="h-5 w-5" /></Node>
        <Node ref={data} label="Data" labelSide="right"><Database className="h-5 w-5" /></Node>
        <Node ref={assumptions} label="Assumptions" labelSide="right"><FileText className="h-5 w-5" /></Node>
        <Node ref={steps} label="Instructions" labelSide="right"><ListChecks className="h-5 w-5" /></Node>
      </div>

      <Node ref={result} label="Result" className="h-16 w-16 border-foreground bg-foreground text-background">
        <Atom className="h-7 w-7" />
      </Node>

      <Node ref={anyone} label="Anyone" className="h-14 w-14">
        <Users className="h-6 w-6" />
      </Node>

      <AnimatedBeam containerRef={containerRef} fromRef={code} toRef={result} curvature={40} {...beam} />
      <AnimatedBeam containerRef={containerRef} fromRef={data} toRef={result} curvature={12} delay={0.4} {...beam} />
      <AnimatedBeam containerRef={containerRef} fromRef={assumptions} toRef={result} curvature={-12} delay={0.8} {...beam} />
      <AnimatedBeam containerRef={containerRef} fromRef={steps} toRef={result} curvature={-40} delay={1.2} {...beam} />
      <AnimatedBeam containerRef={containerRef} fromRef={result} toRef={anyone} duration={3} {...beam} />
    </div>
  );
}
