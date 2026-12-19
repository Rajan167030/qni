"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Save, Mail, Phone, Linkedin, Twitter, Loader2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSettings, saveSettings, SiteSettings } from "@/lib/settings-store";

interface WinterSchoolRegistrationStatusResponse {
  success?: unknown;
  data?: { isOpen?: unknown };
  error?: unknown;
}

export default function AdminSettingsPage() {
  const router = useRouter();
  const [formData, setFormData] = useState<SiteSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [winterSchoolIsOpen, setWinterSchoolIsOpen] = useState<boolean | null>(
    null,
  );
  const [isWinterSchoolStatusLoading, setIsWinterSchoolStatusLoading] =
    useState(false);
  const [isWinterSchoolStatusSaving, setIsWinterSchoolStatusSaving] =
    useState(false);
  const [winterSchoolStatusError, setWinterSchoolStatusError] = useState("");
  const [winterSchoolStatusMessage, setWinterSchoolStatusMessage] =
    useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const auth = localStorage.getItem("qni_admin_authenticated");
      if (auth !== "true") {
        router.push("/admin");
      }
    }
  }, [router]);

  const loadWinterSchoolRegistrationStatus = useCallback(async () => {
    setIsWinterSchoolStatusLoading(true);
    setWinterSchoolStatusError("");
    try {
      const response = await fetch("/api/winter-school/registration-status", {
        cache: "no-store",
      });
      const result =
        (await response.json()) as WinterSchoolRegistrationStatusResponse;

      if (
        !response.ok ||
        result.success !== true ||
        typeof result.data?.isOpen !== "boolean"
      ) {
        throw new Error(
          typeof result.error === "string"
            ? result.error
            : "Could not load Winter School registration status.",
        );
      }

      setWinterSchoolIsOpen(result.data.isOpen);
    } catch (error) {
      console.error(
        "[Admin Settings] Could not load Winter School registration status:",
        error,
      );
      setWinterSchoolStatusError(
        error instanceof Error
          ? error.message
          : "Could not load Winter School registration status.",
      );
    } finally {
      setIsWinterSchoolStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWinterSchoolRegistrationStatus();
  }, [loadWinterSchoolRegistrationStatus]);

  useEffect(() => {
    let active = true;
    getSettings()
      .then((settings) => {
        if (active) setFormData(settings);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => (prev ? { ...prev, [name]: value } : prev));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;
    setIsSaving(true);
    setSuccessMessage("");
    await saveSettings(formData);
    setSuccessMessage("Contact details updated — live on the site now.");
    setIsSaving(false);
  };

  const handleWinterSchoolStatusChange = async () => {
    if (winterSchoolIsOpen === null || isWinterSchoolStatusSaving) return;

    const nextIsOpen = !winterSchoolIsOpen;
    setIsWinterSchoolStatusSaving(true);
    setWinterSchoolStatusError("");
    setWinterSchoolStatusMessage("");

    try {
      const response = await fetch("/api/winter-school/registration-status", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOpen: nextIsOpen }),
      });
      const result =
        (await response.json()) as WinterSchoolRegistrationStatusResponse;

      if (
        !response.ok ||
        result.success !== true ||
        result.data?.isOpen !== nextIsOpen
      ) {
        throw new Error(
          typeof result.error === "string"
            ? result.error
            : "Could not update Winter School registration status.",
        );
      }

      setWinterSchoolIsOpen(nextIsOpen);
      setWinterSchoolStatusMessage(
        nextIsOpen
          ? "Winter School applications are now open."
          : "Winter School applications are now closed.",
      );
    } catch (error) {
      console.error(
        "[Admin Settings] Could not update Winter School registration status:",
        error,
      );
      setWinterSchoolStatusError(
        error instanceof Error
          ? error.message
          : "Could not update Winter School registration status.",
      );
    } finally {
      setIsWinterSchoolStatusSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-foreground/10 px-6 lg:px-12 py-4">
        <div className="max-w-[900px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="p-2 rounded-full border border-foreground/15 hover:bg-foreground/10 text-foreground transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="font-display text-2xl font-bold flex items-center gap-2">
                Site Settings
                <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Admin
                </span>
              </h1>
              <p className="text-xs text-muted-foreground font-mono">
                Manage public contact details and Winter School registration availability
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[900px] mx-auto px-6 lg:px-12 py-8 space-y-6">
        {successMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-mono flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        <section
          aria-labelledby="winter-school-registration-settings-title"
          className="rounded-3xl border border-foreground/15 bg-foreground/[0.03] p-6 shadow-xl lg:p-8"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h2
                  id="winter-school-registration-settings-title"
                  className="font-display text-xl font-semibold"
                >
                  Winter School Registration
                </h2>
                <span
                  role="status"
                  aria-live="polite"
                  className={`rounded-full border px-3 py-1 text-[11px] font-mono uppercase tracking-wide ${
                    winterSchoolIsOpen === null
                      ? "border-foreground/15 bg-foreground/5 text-muted-foreground"
                      : winterSchoolIsOpen
                        ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                        : "border-amber-500/20 bg-amber-500/10 text-amber-400"
                  }`}
                >
                  {isWinterSchoolStatusLoading && winterSchoolIsOpen === null
                    ? "Loading status"
                    : winterSchoolIsOpen === null
                      ? "Status unavailable"
                      : winterSchoolIsOpen
                        ? "Applications open"
                        : "Applications closed"}
                </span>
              </div>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                Control whether new applicants can submit the QuantumXAI Winter
                School application. Changes take effect immediately.
              </p>
            </div>

            {winterSchoolIsOpen === null ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => void loadWinterSchoolRegistrationStatus()}
                disabled={isWinterSchoolStatusLoading}
                className="h-11 shrink-0 rounded-xl px-5"
              >
                {isWinterSchoolStatusLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Checking...
                  </>
                ) : (
                  "Retry status"
                )}
              </Button>
            ) : (
              <Button
                type="button"
                variant={winterSchoolIsOpen ? "destructive" : "default"}
                onClick={() => void handleWinterSchoolStatusChange()}
                disabled={isWinterSchoolStatusSaving}
                className="h-11 shrink-0 rounded-xl px-5"
              >
                {isWinterSchoolStatusSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Updating...
                  </>
                ) : winterSchoolIsOpen ? (
                  "Close applications"
                ) : (
                  "Reopen applications"
                )}
              </Button>
            )}
          </div>

          {winterSchoolStatusError && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {winterSchoolStatusError}
            </p>
          )}
          {winterSchoolStatusMessage && (
            <p
              role="status"
              aria-live="polite"
              className="mt-4 flex items-center gap-2 text-sm text-emerald-400"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              {winterSchoolStatusMessage}
            </p>
          )}
        </section>

        {isLoading || !formData ? (
          <div className="flex items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading current settings...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="border border-foreground/15 bg-foreground/[0.03] rounded-3xl p-6 lg:p-8 space-y-5 shadow-xl">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-mono uppercase text-muted-foreground mb-1">
                <Mail className="w-3.5 h-3.5" /> General Questions Email
              </label>
              <input
                type="email" name="generalEmail" required value={formData.generalEmail} onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-sm text-foreground focus:outline-none focus:border-foreground/50 transition-colors"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-mono uppercase text-muted-foreground mb-1">
                <Mail className="w-3.5 h-3.5" /> Mentorship & Opportunities Email
              </label>
              <input
                type="email" name="mentorshipEmail" required value={formData.mentorshipEmail} onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-sm text-foreground focus:outline-none focus:border-foreground/50 transition-colors"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-mono uppercase text-muted-foreground mb-1">
                  <Phone className="w-3.5 h-3.5" /> Phone (Display)
                </label>
                <input
                  type="text" name="phoneDisplay" required value={formData.phoneDisplay} onChange={handleChange}
                  placeholder="+1 555 123 4567"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-sm text-foreground focus:outline-none focus:border-foreground/50 transition-colors"
                />
              </div>
              <div>
                <label className="flex items-center gap-1.5 text-xs font-mono uppercase text-muted-foreground mb-1">
                  <Phone className="w-3.5 h-3.5" /> Phone (tel: link, no spaces)
                </label>
                <input
                  type="text" name="phoneLink" required value={formData.phoneLink} onChange={handleChange}
                  placeholder="+15551234567"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-xs font-mono text-foreground focus:outline-none focus:border-foreground/50 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-mono uppercase text-muted-foreground mb-1">
                <Linkedin className="w-3.5 h-3.5" /> LinkedIn URL
              </label>
              <input
                type="url" name="linkedin" value={formData.linkedin} onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-xs font-mono text-foreground focus:outline-none focus:border-foreground/50 transition-colors"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-mono uppercase text-muted-foreground mb-1">
                <Twitter className="w-3.5 h-3.5" /> Twitter / X URL
              </label>
              <input
                type="url" name="twitter" value={formData.twitter} onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-xs font-mono text-foreground focus:outline-none focus:border-foreground/50 transition-colors"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-mono uppercase text-muted-foreground mb-1">
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Community Invite Link
              </label>
              <input
                type="url" name="whatsappGroupLink" required value={formData.whatsappGroupLink} onChange={handleChange}
                placeholder="https://chat.whatsapp.com/xxxxxxxxxxxxxxxx"
                className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/15 bg-background text-xs font-mono text-foreground focus:outline-none focus:border-foreground/50 transition-colors"
              />
              <p className="text-[11px] text-muted-foreground font-mono mt-1.5">
                Anyone who joins the community or registers for an event is auto-redirected here to join the group in one tap.
              </p>
            </div>

            <Button
              type="submit" disabled={isSaving}
              className="w-full h-11 rounded-xl bg-foreground text-background font-semibold text-sm flex items-center justify-center gap-2 hover:bg-foreground/90 transition-all shadow-md"
            >
              {isSaving ? <span>Saving...</span> : (<><Save className="w-4 h-4" /><span>Save Changes</span></>)}
            </Button>
          </form>
        )}
      </main>
    </div>
  );
}
