"use client";

import { useRef, useState } from "react";
import { HeroPipelineSection } from "./HeroPipelineSection";
import { PartASection } from "./PartASection";
import { PartBSection } from "./PartBSection";
import { ProofFaqSection } from "./ProofFaqSection";
import { RegistrationDialog } from "./RegistrationDialog";

export default function QmlProgram() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const triggerRef = useRef<HTMLElement | null>(null);

  const handleApplyClick = (triggerEl: HTMLElement | null) => {
    triggerRef.current = triggerEl;
    setIsFormOpen(true);
  };

  return (
    <div className="relative">
      {/* Vertical architectural drafting rails framing the centered 1200px column */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden px-4 sm:px-6 lg:px-12 md:block"
      >
        <div className="relative mx-auto h-full max-w-[1200px]">
          <div className="absolute inset-y-0 -left-4 w-px border-l border-dashed border-foreground/10 lg:-left-6" />
          <div className="absolute inset-y-0 -right-4 w-px border-r border-dashed border-foreground/10 lg:-right-6" />
        </div>
      </div>

      <HeroPipelineSection onApplyClick={handleApplyClick} />
      <PartASection />
      <PartBSection />
      <ProofFaqSection onApplyClick={handleApplyClick} />

      <RegistrationDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        returnFocusTo={triggerRef.current}
      />
    </div>
  );
}
