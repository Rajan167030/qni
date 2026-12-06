"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface ScrollRevealProps {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}

/**
 * Lazy-scroll reveal wrapper using IntersectionObserver.
 * Respects prefers-reduced-motion and avoids layout thrashing.
 */
export function ScrollReveal({
  children,
  delayMs = 0,
  className = "",
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -32px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: visible ? `${delayMs}ms` : "0ms" }}
      className={`transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
        visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Corner crosshair registration marks aligned to the outer drafting rails on md+.
 */
export function RailCrosshairs() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 hidden px-4 sm:px-6 lg:px-12 md:block"
    >
      <div className="relative mx-auto max-w-[1200px]">
        <span className="absolute -left-4 -top-[6px] h-[11px] w-[11px] -translate-x-1/2 text-foreground/30 before:absolute before:left-[5px] before:top-0 before:h-[11px] before:w-px before:bg-current after:absolute after:left-0 after:top-[5px] after:h-px after:w-[11px] after:bg-current lg:-left-6" />
        <span className="absolute -right-4 -top-[6px] h-[11px] w-[11px] translate-x-1/2 text-foreground/30 before:absolute before:left-[5px] before:top-0 before:h-[11px] before:w-px before:bg-current after:absolute after:left-0 after:top-[5px] after:h-px after:w-[11px] after:bg-current lg:-right-6" />
      </div>
    </div>
  );
}

interface DraftBadgeProps {
  children: ReactNode;
  variant?: "default" | "inverted";
  className?: string;
}

/**
 * Simple flat rectangular tag with thin 1px border.
 */
export function DraftBadge({
  children,
  variant = "default",
  className = "",
}: DraftBadgeProps) {
  const frameClasses =
    variant === "inverted"
      ? "border-background/25 bg-transparent text-background/85"
      : "border-foreground/15 bg-background text-muted-foreground";

  return (
    <span
      className={`inline-flex max-w-full items-center justify-center gap-2 rounded-[4px] border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.15em] ${frameClasses} ${className}`}
    >
      {children}
    </span>
  );
}

interface SectionFrameProps {
  id?: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
}

/**
 * Architectural section frame with horizontal divider, corner registration marks,
 * lazy-scroll reveal, and centered display heading.
 */
export function SectionFrame({
  id,
  title,
  subtitle,
  children,
  className = "",
}: SectionFrameProps) {
  return (
    <section
      id={id}
      className={`relative scroll-mt-28 border-t border-foreground/10 px-4 py-16 sm:px-6 lg:px-12 lg:py-24 ${className}`}
    >
      <RailCrosshairs />

      <div className="relative mx-auto max-w-[1200px]">
        <ScrollReveal>
          <header className="mx-auto max-w-3xl text-center">
            <h2 className="font-display text-3xl leading-[1.06] tracking-tight text-foreground sm:text-5xl">
              {title}
            </h2>
            {subtitle ? (
              <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                {subtitle}
              </p>
            ) : null}
          </header>
        </ScrollReveal>

        <ScrollReveal delayMs={90} className="mt-12 lg:mt-14">
          {children}
        </ScrollReveal>
      </div>
    </section>
  );
}
