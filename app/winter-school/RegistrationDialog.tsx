"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CheckCircle2,
  Gamepad2,
  Hash,
  Instagram,
  Loader2,
  MessageCircle,
  XIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import {
  ACADEMIC_STATUS_OPTIONS,
  EXPERIENCE_LEVEL_OPTIONS,
  HOW_DID_YOU_HEAR_OPTIONS,
  ISO_COUNTRIES,
  PRIMARY_INTEREST_OPTIONS,
  TOOLS_OPTIONS,
  WINTERNSHIP_INTEREST_OPTIONS,
  WINTERNSHIP_NOTE_TEXT,
  winterSchoolRegistrationSchema,
  type WinterSchoolRegistrationInput,
} from "./schema";

interface RegistrationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocusTo?: HTMLElement | null;
}

const WINTER_SCHOOL_SUCCESS_MESSAGE =
  "Thank you for your application. Your application has been submitted. We will email you the details.";

const COMMUNITY_LINKS = [
  {
    label: "Join our Discord",
    href: "https://discord.gg/Cj2RdxQ3E",
    Icon: Gamepad2,
  },
  {
    label: "Follow us on Instagram",
    href: "https://www.instagram.com/qnexusglobal_?gwpx=Z3o1eHJhMWEzOGZh",
    Icon: Instagram,
  },
  {
    label: "Join our WhatsApp channel",
    href: "https://chat.whatsapp.com/KsXX9PhuNIJ2hsJF3RGBxg?s=cl&p=i&iam=2",
    Icon: MessageCircle,
  },
  {
    label: "Join our Slack workspace",
    href: "https://join.slack.com/t/quantumnexusglobal/shared_invite/zt-4hlw3d55z-YJe8ryIFHE04awSIcZhFGw",
    Icon: Hash,
  },
] as const;

const DEFAULT_VALUES: WinterSchoolRegistrationInput = {
  fullName: "",
  email: "",
  country: "",
  institution: "",
  academicStatus: undefined as unknown as WinterSchoolRegistrationInput["academicStatus"],
  academicStatusOther: "",
  fieldOfStudy: "",
  quantumExperience: undefined as unknown as WinterSchoolRegistrationInput["quantumExperience"],
  aiMlExperience: undefined as unknown as WinterSchoolRegistrationInput["aiMlExperience"],
  tools: [],
  toolsOther: "",
  primaryInterest: undefined as unknown as WinterSchoolRegistrationInput["primaryInterest"],
  whyInterested: "",
  hopesToGain: "",
  winternshipInterest: undefined as unknown as WinterSchoolRegistrationInput["winternshipInterest"],
  linkedinUrl: "",
  githubUrl: "",
  howDidYouHear: undefined as unknown as WinterSchoolRegistrationInput["howDidYouHear"],
  howDidYouHearOther: "",
  additionalComments: "",
  website: "",
};

const ORDERED_FIELDS: Array<keyof WinterSchoolRegistrationInput> = [
  "fullName",
  "email",
  "country",
  "institution",
  "academicStatus",
  "academicStatusOther",
  "fieldOfStudy",
  "quantumExperience",
  "aiMlExperience",
  "tools",
  "toolsOther",
  "primaryInterest",
  "whyInterested",
  "hopesToGain",
  "winternshipInterest",
  "linkedinUrl",
  "githubUrl",
  "howDidYouHear",
  "howDidYouHearOther",
  "additionalComments",
];

function FieldError({
  id,
  message,
}: {
  id: string;
  message?: string;
}) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-destructive"
    >
      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}

export function RegistrationDialog({
  open,
  onOpenChange,
  returnFocusTo,
}: RegistrationDialogProps) {
  const [submitState, setSubmitState] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [submitMessage, setSubmitMessage] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const formBodyRef = useRef<HTMLDivElement>(null);
  const keepEditingRef = useRef<HTMLButtonElement>(null);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm<WinterSchoolRegistrationInput>({
    resolver: zodResolver(winterSchoolRegistrationSchema),
    defaultValues: DEFAULT_VALUES,
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const academicStatus = watch("academicStatus");
  const selectedTools = watch("tools") ?? [];
  const howDidYouHear = watch("howDidYouHear");
  const whyInterestedVal = watch("whyInterested") ?? "";
  const hopesToGainVal = watch("hopesToGain") ?? "";
  const additionalCommentsVal = watch("additionalComments") ?? "";

  useEffect(() => {
    if (confirmDiscard) {
      keepEditingRef.current?.focus();
    }
  }, [confirmDiscard]);

  const handleCloseConfirmed = useCallback(() => {
    setConfirmDiscard(false);
    setSubmitState("idle");
    setSubmitMessage("");
    reset(DEFAULT_VALUES);
    onOpenChange(false);
  }, [onOpenChange, reset]);

  const requestClose = useCallback(() => {
    if (submitState === "submitting") return;
    if (submitState === "success" || !isDirty) {
      handleCloseConfirmed();
      return;
    }
    setConfirmDiscard(true);
  }, [handleCloseConfirmed, isDirty, submitState]);

  const focusFirstError = useCallback(
    (fieldErrors: typeof errors) => {
      for (const field of ORDERED_FIELDS) {
        if (fieldErrors[field]) {
          const el = document.getElementById(`ws-${field}`);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
            el.focus();
            return;
          }
          const fallback = document.querySelector<HTMLElement>(
            `[data-field="${field}"] button, [data-field="${field}"] input`,
          );
          if (fallback) {
            fallback.scrollIntoView({ behavior: "smooth", block: "center" });
            fallback.focus();
            return;
          }
        }
      }
    },
    [],
  );

  const onSubmit = async (data: WinterSchoolRegistrationInput) => {
    setConfirmDiscard(false);
    setSubmitState("submitting");
    setSubmitMessage("");

    const payload = {
      ...data,
      academicStatusOther:
        data.academicStatus === "Other" ? data.academicStatusOther : "",
      toolsOther: data.tools.includes("Other") ? data.toolsOther : "",
      howDidYouHearOther:
        data.howDidYouHear === "Other" ? data.howDidYouHearOther : "",
    };

    try {
      const response = await fetch("/api/winter-school", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        if (result?.fieldErrors && typeof result.fieldErrors === "object") {
          for (const [key, msg] of Object.entries(result.fieldErrors)) {
            if (typeof msg === "string") {
              setError(key as keyof WinterSchoolRegistrationInput, {
                type: "server",
                message: msg,
              });
            }
          }
        }
        setSubmitState("error");
        setSubmitMessage(
          result?.error ||
            "We could not submit your application. Please review your details and try again.",
        );
        return;
      }

      setSubmitState("success");
      setSubmitMessage(WINTER_SCHOOL_SUCCESS_MESSAGE);
      reset(DEFAULT_VALUES);
    } catch {
      setSubmitState("error");
      setSubmitMessage(
        "Network error while submitting your application. Your inputs are preserved—please retry.",
      );
    }
  };

  const handleToggleTool = (
    tool: (typeof TOOLS_OPTIONS)[number],
    checked: boolean,
    current: Array<(typeof TOOLS_OPTIONS)[number]>,
    onChange: (next: Array<(typeof TOOLS_OPTIONS)[number]>) => void,
  ) => {
    if (tool === "None") {
      if (checked) {
        onChange(["None"]);
        setValue("toolsOther", "", { shouldValidate: true });
      } else {
        onChange([]);
      }
      return;
    }

    const withoutNone = current.filter((item) => item !== "None");
    if (checked) {
      onChange([...withoutNone, tool]);
    } else {
      const next = withoutNone.filter((item) => item !== tool);
      onChange(next);
      if (tool === "Other") {
        setValue("toolsOther", "", { shouldValidate: true });
      }
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          requestClose();
        } else {
          onOpenChange(true);
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        onEscapeKeyDown={(e) => {
          e.preventDefault();
          requestClose();
        }}
        onPointerDownOutside={(e) => {
          e.preventDefault();
          requestClose();
        }}
        onInteractOutside={(e) => {
          e.preventDefault();
          requestClose();
        }}
        onCloseAutoFocus={(e) => {
          if (returnFocusTo && document.contains(returnFocusTo)) {
            e.preventDefault();
            returnFocusTo.focus();
          }
        }}
        aria-modal="true"
        className="inset-0 flex h-[100dvh] max-h-[100dvh] w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 bg-background p-0 shadow-2xl sm:inset-auto sm:top-[50%] sm:left-[50%] sm:h-auto sm:max-h-[90dvh] sm:w-[calc(100%-2rem)] sm:max-w-3xl sm:translate-x-[-50%] sm:translate-y-[-50%] sm:rounded-2xl sm:border sm:border-foreground/15 lg:max-w-4xl"
      >
        {/* Sticky Header */}
        <DialogHeader className="sticky top-0 z-20 flex-row items-start justify-between gap-4 border-b border-foreground/12 bg-card px-5 py-4 text-left sm:px-8 sm:py-5">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              Applications Open · Online Program
            </p>
            <DialogTitle className="mt-1 font-display text-2xl leading-tight text-foreground sm:text-3xl">
              {submitState === "success"
                ? "Application submitted"
                : "Apply for QuantumXAI Winter School"}
            </DialogTitle>
            <DialogDescription className="mt-1 text-xs text-muted-foreground sm:text-sm">
              {submitState === "success"
                ? "Connect with the QuantumXAI community while you wait."
                : "Fields marked with * are required."}
            </DialogDescription>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close application form"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-foreground/15 bg-background text-foreground transition-colors hover:bg-foreground/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </DialogHeader>

        {/* Body */}
        {submitState === "success" ? (
          <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-5 py-8 text-center sm:px-10 sm:py-12">
            <section
              aria-labelledby="ws-confirmation-title"
              className="w-full max-w-2xl rounded-2xl border border-foreground/12 bg-card p-6 shadow-xs sm:p-8"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-foreground/15 bg-background text-foreground">
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </div>
              <h3
                id="ws-confirmation-title"
                className="mt-5 font-display text-3xl text-foreground"
              >
                Application Received
              </h3>
              <p
                role="status"
                aria-live="polite"
                className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base"
              >
                {submitMessage}
              </p>
              <div
                aria-label="Join our community"
                className="mt-7 flex flex-wrap justify-center gap-2.5"
              >
                {COMMUNITY_LINKS.map(({ label, href, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-foreground/15 bg-background px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-foreground/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:w-auto"
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </a>
                ))}
              </div>
            </section>
            <Button
              type="button"
              onClick={handleCloseConfirmed}
              className="mt-6 h-11 rounded-xl bg-foreground px-7 text-sm font-medium text-background hover:opacity-90"
            >
              Return to Winter School
            </Button>
          </div>
        ) : (
          <form
            id="winter-school-registration-form"
            noValidate
            onSubmit={handleSubmit(onSubmit, focusFirstError)}
            className="relative flex min-h-0 flex-1 flex-col"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
            >
              <label htmlFor="ws-website">Website</label>
              <input
                id="ws-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                {...register("website")}
              />
            </div>
            <div
              ref={formBodyRef}
              className="flex-1 space-y-8 overflow-y-auto px-5 py-6 sm:px-8"
            >
              {submitState === "error" && submitMessage && (
                <div
                  role="alert"
                  className="flex flex-col gap-3 rounded-2xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{submitMessage}</span>
                  </div>
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    className="shrink-0 rounded-xl border-destructive/40 text-destructive hover:bg-destructive/10"
                  >
                    Retry
                  </Button>
                </div>
              )}

              {/* Section 1 */}
              <section
                aria-labelledby="ws-sec-1"
                className="space-y-5 rounded-2xl border border-foreground/12 bg-card p-5 sm:p-6"
              >
                <div className="border-b border-foreground/10 pb-3">
                  <h3
                    id="ws-sec-1"
                    className="font-display text-2xl text-foreground"
                  >
                    1. Personal &amp; Academic Details
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="ws-fullName">Full Name *</Label>
                    <Input
                      id="ws-fullName"
                      type="text"
                      autoComplete="name"
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={
                        errors.fullName ? "ws-fullName-err" : undefined
                      }
                      className="mt-2 h-10 rounded-xl bg-background"
                      placeholder="Ada Lovelace"
                      {...register("fullName")}
                    />
                    <FieldError
                      id="ws-fullName-err"
                      message={errors.fullName?.message}
                    />
                  </div>

                  <div>
                    <Label htmlFor="ws-email">Email *</Label>
                    <Input
                      id="ws-email"
                      type="email"
                      autoComplete="email"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? "ws-email-err" : undefined}
                      className="mt-2 h-10 rounded-xl bg-background"
                      placeholder="ada@university.edu"
                      {...register("email")}
                    />
                    <FieldError id="ws-email-err" message={errors.email?.message} />
                  </div>

                  <div>
                    <Label htmlFor="ws-country">Country *</Label>
                    <Controller
                      name="country"
                      control={control}
                      render={({ field }) => (
                        <Select
                          value={field.value || ""}
                          onValueChange={field.onChange}
                          onOpenChange={(isOpen) => {
                            if (!isOpen) field.onBlur();
                          }}
                        >
                          <SelectTrigger
                            id="ws-country"
                            ref={field.ref}
                            aria-invalid={Boolean(errors.country)}
                            aria-describedby={
                              errors.country ? "ws-country-err" : undefined
                            }
                            className="mt-2 h-10 w-full rounded-xl bg-background"
                          >
                            <SelectValue placeholder="Select your country" />
                          </SelectTrigger>
                          <SelectContent className="max-h-72">
                            {ISO_COUNTRIES.map((country) => (
                              <SelectItem key={country} value={country}>
                                {country}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    <FieldError
                      id="ws-country-err"
                      message={errors.country?.message}
                    />
                  </div>

                  <div>
                    <Label htmlFor="ws-institution">
                      University / Institution *
                    </Label>
                    <Input
                      id="ws-institution"
                      type="text"
                      autoComplete="organization"
                      aria-invalid={Boolean(errors.institution)}
                      aria-describedby={
                        errors.institution ? "ws-institution-err" : undefined
                      }
                      className="mt-2 h-10 rounded-xl bg-background"
                      placeholder="University or organization"
                      {...register("institution")}
                    />
                    <FieldError
                      id="ws-institution-err"
                      message={errors.institution?.message}
                    />
                  </div>
                </div>

                <fieldset
                  data-field="academicStatus"
                  aria-describedby={
                    errors.academicStatus ? "ws-academicStatus-err" : undefined
                  }
                >
                  <legend className="text-sm font-medium text-foreground">
                    Current Academic Status *
                  </legend>
                  <Controller
                    name="academicStatus"
                    control={control}
                    render={({ field }) => (
                      <RadioGroup
                        value={field.value ?? ""}
                        onValueChange={(val) => {
                          field.onChange(val);
                          if (val !== "Other") {
                            setValue("academicStatusOther", "", {
                              shouldValidate: true,
                            });
                          }
                        }}
                        onBlur={field.onBlur}
                        className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
                      >
                        {ACADEMIC_STATUS_OPTIONS.map((option, idx) => {
                          const optId = `ws-academicStatus-${idx}`;
                          return (
                            <label
                              key={option}
                              htmlFor={optId}
                              className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-foreground/12 bg-background px-3.5 py-2.5 text-sm transition-colors hover:border-foreground/30 has-[[data-state=checked]]:border-foreground has-[[data-state=checked]]:bg-foreground/[0.04]"
                            >
                              <RadioGroupItem
                                id={optId}
                                value={option}
                                ref={idx === 0 ? field.ref : undefined}
                              />
                              <span>{option}</span>
                            </label>
                          );
                        })}
                      </RadioGroup>
                    )}
                  />
                  <FieldError
                    id="ws-academicStatus-err"
                    message={errors.academicStatus?.message}
                  />

                  {academicStatus === "Other" && (
                    <div className="mt-3">
                      <Label htmlFor="ws-academicStatusOther">
                        Specify Academic Status *
                      </Label>
                      <Input
                        id="ws-academicStatusOther"
                        type="text"
                        aria-invalid={Boolean(errors.academicStatusOther)}
                        aria-describedby={
                          errors.academicStatusOther
                            ? "ws-academicStatusOther-err"
                            : undefined
                        }
                        className="mt-2 h-10 rounded-xl bg-background"
                        placeholder="e.g., High school student, Independent researcher"
                        {...register("academicStatusOther")}
                      />
                      <FieldError
                        id="ws-academicStatusOther-err"
                        message={errors.academicStatusOther?.message}
                      />
                    </div>
                  )}
                </fieldset>

                <div>
                  <Label htmlFor="ws-fieldOfStudy">
                    Field of Study / Major *
                  </Label>
                  <Input
                    id="ws-fieldOfStudy"
                    type="text"
                    aria-invalid={Boolean(errors.fieldOfStudy)}
                    aria-describedby={
                      errors.fieldOfStudy ? "ws-fieldOfStudy-err" : undefined
                    }
                    className="mt-2 h-10 rounded-xl bg-background"
                    placeholder="e.g., Computer Science, Physics, Mathematics"
                    {...register("fieldOfStudy")}
                  />
                  <FieldError
                    id="ws-fieldOfStudy-err"
                    message={errors.fieldOfStudy?.message}
                  />
                </div>
              </section>

              {/* Section 2 */}
              <section
                aria-labelledby="ws-sec-2"
                className="space-y-5 rounded-2xl border border-foreground/12 bg-card p-5 sm:p-6"
              >
                <div className="border-b border-foreground/10 pb-3">
                  <h3
                    id="ws-sec-2"
                    className="font-display text-2xl text-foreground"
                  >
                    2. Technical Background
                  </h3>
                </div>

                <fieldset
                  data-field="quantumExperience"
                  aria-describedby={
                    errors.quantumExperience
                      ? "ws-quantumExperience-err"
                      : undefined
                  }
                >
                  <legend className="text-sm font-medium text-foreground">
                    Quantum Computing experience *
                  </legend>
                  <Controller
                    name="quantumExperience"
                    control={control}
                    render={({ field }) => (
                      <RadioGroup
                        value={field.value ?? ""}
                        onValueChange={field.onChange}
                        onBlur={field.onBlur}
                        className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
                      >
                        {EXPERIENCE_LEVEL_OPTIONS.map((option, idx) => {
                          const optId = `ws-quantumExp-${idx}`;
                          return (
                            <label
                              key={option}
                              htmlFor={optId}
                              className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-foreground/12 bg-background px-3.5 py-2.5 text-sm transition-colors hover:border-foreground/30 has-[[data-state=checked]]:border-foreground has-[[data-state=checked]]:bg-foreground/[0.04]"
                            >
                              <RadioGroupItem
                                id={optId}
                                value={option}
                                ref={idx === 0 ? field.ref : undefined}
                              />
                              <span>{option}</span>
                            </label>
                          );
                        })}
                      </RadioGroup>
                    )}
                  />
                  <FieldError
                    id="ws-quantumExperience-err"
                    message={errors.quantumExperience?.message}
                  />
                </fieldset>

                <fieldset
                  data-field="aiMlExperience"
                  aria-describedby={
                    errors.aiMlExperience ? "ws-aiMlExperience-err" : undefined
                  }
                >
                  <legend className="text-sm font-medium text-foreground">
                    AI/ML experience *
                  </legend>
                  <Controller
                    name="aiMlExperience"
                    control={control}
                    render={({ field }) => (
                      <RadioGroup
                        value={field.value ?? ""}
                        onValueChange={field.onChange}
                        onBlur={field.onBlur}
                        className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
                      >
                        {EXPERIENCE_LEVEL_OPTIONS.map((option, idx) => {
                          const optId = `ws-aiMlExp-${idx}`;
                          return (
                            <label
                              key={option}
                              htmlFor={optId}
                              className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-foreground/12 bg-background px-3.5 py-2.5 text-sm transition-colors hover:border-foreground/30 has-[[data-state=checked]]:border-foreground has-[[data-state=checked]]:bg-foreground/[0.04]"
                            >
                              <RadioGroupItem
                                id={optId}
                                value={option}
                                ref={idx === 0 ? field.ref : undefined}
                              />
                              <span>{option}</span>
                            </label>
                          );
                        })}
                      </RadioGroup>
                    )}
                  />
                  <FieldError
                    id="ws-aiMlExperience-err"
                    message={errors.aiMlExperience?.message}
                  />
                </fieldset>

                <fieldset
                  data-field="tools"
                  aria-describedby={errors.tools ? "ws-tools-err" : undefined}
                >
                  <legend className="text-sm font-medium text-foreground">
                    Languages / tools *
                  </legend>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Select all that apply, or choose None.
                  </p>
                  <Controller
                    name="tools"
                    control={control}
                    render={({ field }) => (
                      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                        {TOOLS_OPTIONS.map((tool, idx) => {
                          const checked = field.value?.includes(tool) ?? false;
                          const toolId = `ws-tool-${idx}`;
                          return (
                            <label
                              key={tool}
                              htmlFor={toolId}
                              className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-foreground/12 bg-background px-3.5 py-2.5 text-sm transition-colors hover:border-foreground/30 has-[[data-state=checked]]:border-foreground has-[[data-state=checked]]:bg-foreground/[0.04]"
                            >
                              <Checkbox
                                id={toolId}
                                checked={checked}
                                onBlur={field.onBlur}
                                onCheckedChange={(isChecked) =>
                                  handleToggleTool(
                                    tool,
                                    isChecked === true,
                                    field.value ?? [],
                                    field.onChange,
                                  )
                                }
                              />
                              <span>{tool}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  />
                  <FieldError id="ws-tools-err" message={errors.tools?.message} />

                  {selectedTools.includes("Other") && (
                    <div className="mt-3">
                      <Label htmlFor="ws-toolsOther">
                        Specify Other Languages / Tools *
                      </Label>
                      <Input
                        id="ws-toolsOther"
                        type="text"
                        aria-invalid={Boolean(errors.toolsOther)}
                        aria-describedby={
                          errors.toolsOther ? "ws-toolsOther-err" : undefined
                        }
                        className="mt-2 h-10 rounded-xl bg-background"
                        placeholder="e.g., Cirq, Julia, JAX"
                        {...register("toolsOther")}
                      />
                      <FieldError
                        id="ws-toolsOther-err"
                        message={errors.toolsOther?.message}
                      />
                    </div>
                  )}
                </fieldset>
              </section>

              {/* Section 3 */}
              <section
                aria-labelledby="ws-sec-3"
                className="space-y-5 rounded-2xl border border-foreground/12 bg-card p-5 sm:p-6"
              >
                <div className="border-b border-foreground/10 pb-3">
                  <h3
                    id="ws-sec-3"
                    className="font-display text-2xl text-foreground"
                  >
                    3. Motivation &amp; Program Interests
                  </h3>
                </div>

                <fieldset
                  data-field="primaryInterest"
                  aria-describedby={
                    errors.primaryInterest ? "ws-primaryInterest-err" : undefined
                  }
                >
                  <legend className="text-sm font-medium text-foreground">
                    Most interested in *
                  </legend>
                  <Controller
                    name="primaryInterest"
                    control={control}
                    render={({ field }) => (
                      <RadioGroup
                        value={field.value ?? ""}
                        onValueChange={field.onChange}
                        onBlur={field.onBlur}
                        className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
                      >
                        {PRIMARY_INTEREST_OPTIONS.map((option, idx) => {
                          const optId = `ws-interest-${idx}`;
                          return (
                            <label
                              key={option}
                              htmlFor={optId}
                              className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-foreground/12 bg-background px-3.5 py-2.5 text-sm transition-colors hover:border-foreground/30 has-[[data-state=checked]]:border-foreground has-[[data-state=checked]]:bg-foreground/[0.04]"
                            >
                              <RadioGroupItem
                                id={optId}
                                value={option}
                                ref={idx === 0 ? field.ref : undefined}
                              />
                              <span>{option}</span>
                            </label>
                          );
                        })}
                      </RadioGroup>
                    )}
                  />
                  <FieldError
                    id="ws-primaryInterest-err"
                    message={errors.primaryInterest?.message}
                  />
                </fieldset>

                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <Label htmlFor="ws-whyInterested">Why interested *</Label>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {whyInterestedVal.trim().length} / 1000 (min 50)
                    </span>
                  </div>
                  <Textarea
                    id="ws-whyInterested"
                    rows={4}
                    aria-invalid={Boolean(errors.whyInterested)}
                    aria-describedby={
                      errors.whyInterested ? "ws-whyInterested-err" : undefined
                    }
                    className="mt-2 rounded-xl bg-background"
                    placeholder="Share your interest in Quantum for AI (Q4AI) and/or AI for Quantum (AI4Q)."
                    {...register("whyInterested")}
                  />
                  <FieldError
                    id="ws-whyInterested-err"
                    message={errors.whyInterested?.message}
                  />
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <Label htmlFor="ws-hopesToGain">
                      What do you hope to gain *
                    </Label>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {hopesToGainVal.trim().length} / 1000 (min 30)
                    </span>
                  </div>
                  <Textarea
                    id="ws-hopesToGain"
                    rows={3}
                    aria-invalid={Boolean(errors.hopesToGain)}
                    aria-describedby={
                      errors.hopesToGain ? "ws-hopesToGain-err" : undefined
                    }
                    className="mt-2 rounded-xl bg-background"
                    placeholder="Describe the skills, collaborations, or research outcomes you are aiming for."
                    {...register("hopesToGain")}
                  />
                  <FieldError
                    id="ws-hopesToGain-err"
                    message={errors.hopesToGain?.message}
                  />
                </div>
              </section>

              {/* Section 4 */}
              <section
                aria-labelledby="ws-sec-4"
                className="space-y-5 rounded-2xl border border-foreground/12 bg-card p-5 sm:p-6"
              >
                <div className="border-b border-foreground/10 pb-3">
                  <h3
                    id="ws-sec-4"
                    className="font-display text-2xl text-foreground"
                  >
                    4. Research Winternship
                  </h3>
                </div>

                <div className="rounded-xl border border-foreground/15 bg-foreground/[0.04] p-4 text-sm leading-relaxed text-foreground">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    Winternship Opportunity Note
                  </p>
                  <p className="mt-2">{WINTERNSHIP_NOTE_TEXT}</p>
                </div>

                <fieldset
                  data-field="winternshipInterest"
                  aria-describedby={
                    errors.winternshipInterest
                      ? "ws-winternshipInterest-err"
                      : undefined
                  }
                >
                  <legend className="text-sm font-medium leading-relaxed text-foreground">
                    Would you also be interested in applying for the 2-Month
                    Research Winternship following the Winter School? *
                  </legend>
                  <Controller
                    name="winternshipInterest"
                    control={control}
                    render={({ field }) => (
                      <RadioGroup
                        value={field.value ?? ""}
                        onValueChange={field.onChange}
                        onBlur={field.onBlur}
                        className="mt-3 grid grid-cols-2 gap-3 sm:max-w-xs"
                      >
                        {WINTERNSHIP_INTEREST_OPTIONS.map((option, idx) => {
                          const optId = `ws-winternship-${idx}`;
                          return (
                            <label
                              key={option}
                              htmlFor={optId}
                              className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-foreground/12 bg-background px-4 py-2.5 text-sm transition-colors hover:border-foreground/30 has-[[data-state=checked]]:border-foreground has-[[data-state=checked]]:bg-foreground/[0.04]"
                            >
                              <RadioGroupItem
                                id={optId}
                                value={option}
                                ref={idx === 0 ? field.ref : undefined}
                              />
                              <span>{option}</span>
                            </label>
                          );
                        })}
                      </RadioGroup>
                    )}
                  />
                  <FieldError
                    id="ws-winternshipInterest-err"
                    message={errors.winternshipInterest?.message}
                  />
                </fieldset>
              </section>

              {/* Section 5 */}
              <section
                aria-labelledby="ws-sec-5"
                className="space-y-5 rounded-2xl border border-foreground/12 bg-card p-5 sm:p-6"
              >
                <div className="border-b border-foreground/10 pb-3">
                  <h3
                    id="ws-sec-5"
                    className="font-display text-2xl text-foreground"
                  >
                    5. Profiles &amp; Additional Information
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="ws-linkedinUrl">LinkedIn (optional)</Label>
                    <Input
                      id="ws-linkedinUrl"
                      type="url"
                      aria-invalid={Boolean(errors.linkedinUrl)}
                      aria-describedby={
                        errors.linkedinUrl ? "ws-linkedinUrl-err" : undefined
                      }
                      className="mt-2 h-10 rounded-xl bg-background"
                      placeholder="https://www.linkedin.com/in/username"
                      {...register("linkedinUrl")}
                    />
                    <FieldError
                      id="ws-linkedinUrl-err"
                      message={errors.linkedinUrl?.message}
                    />
                  </div>

                  <div>
                    <Label htmlFor="ws-githubUrl">GitHub (optional)</Label>
                    <Input
                      id="ws-githubUrl"
                      type="url"
                      aria-invalid={Boolean(errors.githubUrl)}
                      aria-describedby={
                        errors.githubUrl ? "ws-githubUrl-err" : undefined
                      }
                      className="mt-2 h-10 rounded-xl bg-background"
                      placeholder="https://github.com/username"
                      {...register("githubUrl")}
                    />
                    <FieldError
                      id="ws-githubUrl-err"
                      message={errors.githubUrl?.message}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="ws-howDidYouHear">How did you hear *</Label>
                  <Controller
                    name="howDidYouHear"
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value || ""}
                        onValueChange={(val) => {
                          field.onChange(val);
                          if (val !== "Other") {
                            setValue("howDidYouHearOther", "", {
                              shouldValidate: true,
                            });
                          }
                        }}
                        onOpenChange={(isOpen) => {
                          if (!isOpen) field.onBlur();
                        }}
                      >
                        <SelectTrigger
                          id="ws-howDidYouHear"
                          ref={field.ref}
                          aria-invalid={Boolean(errors.howDidYouHear)}
                          aria-describedby={
                            errors.howDidYouHear
                              ? "ws-howDidYouHear-err"
                              : undefined
                          }
                          className="mt-2 h-10 w-full rounded-xl bg-background"
                        >
                          <SelectValue placeholder="Select an option" />
                        </SelectTrigger>
                        <SelectContent>
                          {HOW_DID_YOU_HEAR_OPTIONS.map((option) => (
                            <SelectItem key={option} value={option}>
                              {option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <FieldError
                    id="ws-howDidYouHear-err"
                    message={errors.howDidYouHear?.message}
                  />

                  {howDidYouHear === "Other" && (
                    <div className="mt-3">
                      <Label htmlFor="ws-howDidYouHearOther">
                        Please specify *
                      </Label>
                      <Input
                        id="ws-howDidYouHearOther"
                        type="text"
                        aria-invalid={Boolean(errors.howDidYouHearOther)}
                        aria-describedby={
                          errors.howDidYouHearOther
                            ? "ws-howDidYouHearOther-err"
                            : undefined
                        }
                        className="mt-2 h-10 rounded-xl bg-background"
                        placeholder="Where did you hear about QuantumXAI?"
                        {...register("howDidYouHearOther")}
                      />
                      <FieldError
                        id="ws-howDidYouHearOther-err"
                        message={errors.howDidYouHearOther?.message}
                      />
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <Label htmlFor="ws-additionalComments">
                      Additional comments (optional)
                    </Label>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {additionalCommentsVal.trim().length} / 1000
                    </span>
                  </div>
                  <Textarea
                    id="ws-additionalComments"
                    rows={3}
                    aria-invalid={Boolean(errors.additionalComments)}
                    aria-describedby={
                      errors.additionalComments
                        ? "ws-additionalComments-err"
                        : undefined
                    }
                    className="mt-2 rounded-xl bg-background"
                    placeholder="Anything else you would like the organizers to know."
                    {...register("additionalComments")}
                  />
                  <FieldError
                    id="ws-additionalComments-err"
                    message={errors.additionalComments?.message}
                  />
                </div>
              </section>
            </div>

            {/* Sticky Footer */}
            <div className="sticky bottom-0 z-20 border-t border-foreground/12 bg-card px-5 py-4 sm:px-8">
              {confirmDiscard ? (
                <div
                  role="alertdialog"
                  aria-label="Confirm discard unsaved application"
                  className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <p className="text-sm font-medium text-foreground">
                    Discard your unsaved registration details?
                  </p>
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      ref={keepEditingRef}
                      type="button"
                      variant="outline"
                      onClick={() => setConfirmDiscard(false)}
                      className="h-10 rounded-xl"
                    >
                      Keep editing
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={handleCloseConfirmed}
                      className="h-10 rounded-xl"
                    >
                      Discard &amp; close
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={requestClose}
                    disabled={submitState === "submitting"}
                    className="h-11 rounded-xl border-foreground/20 px-5"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={submitState === "submitting"}
                    className="h-11 rounded-xl bg-foreground px-7 text-sm font-medium text-background hover:opacity-90"
                  >
                    {submitState === "submitting" ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <span>Submit Application</span>
                    )}
                  </Button>
                </div>
              )}
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
