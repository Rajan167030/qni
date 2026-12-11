import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "QuantumXAI Winter School | Q4AI & AI4Q",
  description:
    "A two-week online intensive learning program featuring expert-led lectures, interactive sessions, and hands-on practical activities exploring Quantum for AI (Q4AI) and AI for Quantum (AI4Q). Applications open.",
  alternates: { canonical: "/winter-school" },
};

export default function WinterSchoolLayout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}
