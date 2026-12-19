"use client";

import { useEffect, useRef, useState } from "react";
import { HeroPipelineSection } from "./HeroPipelineSection";
import { PartASection } from "./PartASection";
import { PartBSection } from "./PartBSection";
import { ProofFaqSection } from "./ProofFaqSection";
import { RegistrationDialog } from "./RegistrationDialog";
import type { WinterSchoolRegistrationAvailability } from "./registration-state";

interface RegistrationStatusResponse {
  success?: unknown;
  data?: { isOpen?: unknown };
  error?: unknown;
}

export default function QmlProgram() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [registrationStatus, setRegistrationStatus] =
    useState<WinterSchoolRegistrationAvailability>("checking");
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRegistrationStatus() {
      try {
        const response = await fetch("/api/winter-school/registration-status", {
          cache: "no-store",
          signal: controller.signal,
        });
        const result = (await response.json()) as RegistrationStatusResponse;

        if (
          !response.ok ||
          result.success !== true ||
          typeof result.data?.isOpen !== "boolean"
        ) {
          const message =
            typeof result.error === "string"
              ? result.error
              : "Registration status is unavailable.";
          throw new Error(message);
        }

        setRegistrationStatus(result.data.isOpen ? "open" : "closed");
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("[WinterSchool UI] Could not load registration status:", error);
        setRegistrationStatus("unavailable");
      }
    }

    void loadRegistrationStatus();
    return () => controller.abort();
  }, []);

  const handleApplyClick = (triggerEl: HTMLElement | null) => {
    if (registrationStatus !== "open") return;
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

      <HeroPipelineSection
        onApplyClick={handleApplyClick}
        registrationStatus={registrationStatus}
      />
      <PartASection />
      <PartBSection />
      <ProofFaqSection
        onApplyClick={handleApplyClick}
        registrationStatus={registrationStatus}
      />

      <RegistrationDialog
        open={isFormOpen && registrationStatus === "open"}
        onOpenChange={setIsFormOpen}
        returnFocusTo={triggerRef.current}
      />
    </div>
  );
}
