import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Research Vision | An Open Quantum Computing Lab",
  description:
    "Quantum Nexus Global envisions a nonprofit, open quantum computing lab where people around the world can investigate quantum computing together, whether or not they belong to a university.",
  alternates: { canonical: "/research" },
};

export default function ResearchLayout({ children }: { children: ReactNode }) {
  return children;
}
