import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "QML Winter School & Winternship",
  description:
    "A two-stage Quantum Machine Learning program: a practical Winter School, then a 3-month Winternship judged on classical baselines, reproducibility, and verified contribution records.",
  alternates: { canonical: "/winter-school" },
};

export default function WinterSchoolLayout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}
