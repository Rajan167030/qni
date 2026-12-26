"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bot, CheckCircle2, Loader2, Pencil, RotateCcw, Send, Sparkles, Undo2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DEFAULT_MEETING_LINK } from "@/lib/events-store";
import { answerStep, applicableSteps, applyAnswer, getStep, nextStep, type Answers, type StepId } from "@/lib/event-agent";

const STORAGE_KEY = "qni_event_agent_draft";
const REVIEW_MESSAGE = "That's everything. Check the details below, change anything you like, then publish.";

interface Message {
  from: "agent" | "user";
  text: string;
}

interface Chat {
  id: string;
  answers: Answers;
  /** Set while re-answering a question from the review. */
  editing: StepId | null;
  messages: Message[];
  published: boolean;
}

function newChat(): Chat {
  return {
    id: Date.now().toString(),
    answers: {},
    editing: null,
    messages: [{ from: "agent", text: `Hi! Tell me about your event in your own words, or paste the whole announcement, and I'll fill in the details. We can also go one question at a time.\n\n${nextStep({})!.question}` }],
    published: false,
  };
}

function loadChat(): Chat {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved?.id && saved.answers && Array.isArray(saved.messages)) return saved;
  } catch {}
  return newChat();
}

const displayValue = (value: string) => (value.startsWith("data:") ? "Uploaded image" : value);

export default function EventAgentPage() {
  const router = useRouter();
  const [chat, setChat] = useState<Chat | null>(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState<"upload" | "publish" | "ai" | null>(null);
  /** Set when the AI can't work until its key is fixed; the fixed questions still do. */
  const [aiOff, setAiOff] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (localStorage.getItem("qni_admin_authenticated") !== "true") {
      router.push("/admin");
      return;
    }
    setChat(loadChat());
  }, [router]);

  // Keep the draft so a refresh doesn't lose the answers
  useEffect(() => {
    if (!chat) return;
    try {
      if (chat.published) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, JSON.stringify(chat));
    } catch {}
  }, [chat]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
    if (!busy) inputRef.current?.focus();
  }, [chat, busy]);

  if (!chat) return null;

  const step = chat.published ? null : chat.editing ? getStep(chat.editing) : nextStep(chat.answers);
  const steps = applicableSteps(chat.answers);
  const answeredCount = steps.filter((s) => chat.answers[s.id] !== undefined).length;
  const reviewing = !step && !chat.published;

  const say = (...messages: Message[]) =>
    setChat((c) => c && { ...c, messages: [...c.messages, ...messages] });

  const submit = (raw: string) => {
    if (!step || busy) return;
    const result = answerStep(step.id, raw, chat.answers);
    const userMessage: Message = { from: "user", text: displayValue(raw.trim()) || "Skip" };
    if (!result.ok) {
      // Leave the text in the box so it can be corrected
      say(userMessage, { from: "agent", text: result.error });
      return;
    }
    // Show how the answer was understood, e.g. "tomorrow" becomes a real date
    userMessage.text = displayValue(result.value) || "Skip";
    const answers = applyAnswer(chat.answers, step.id, result.value);
    const next = nextStep(answers);
    setChat({
      ...chat,
      answers,
      editing: null,
      messages: [...chat.messages, userMessage, { from: "agent", text: next ? next.question : REVIEW_MESSAGE }],
    });
    setInput("");
  };

  /** Send a free-form message to the AI. Without it, the text is taken as the answer to the current question. */
  const ask = async (raw: string, isAnswer = true) => {
    const text = raw.trim();
    if (!text || busy) return;
    const isLinkAnswer = (step?.id === "meetingLink" || step?.id === "imageUrl") && !/\s/.test(text);
    if (isAnswer && step && (aiOff || isLinkAnswer)) return submit(text);

    const before = chat;
    const asked = [...chat.messages, { from: "user" as const, text }];
    setBusy("ai");
    setInput("");
    setChat({ ...before, messages: asked });
    try {
      const res = await fetch("/api/admin/event-agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, answers: before.answers, editing: before.editing, history: before.messages.slice(-6) }),
      });
      const result = await res.json();
      if (result.success) {
        const { reply, answers, editing } = result.data;
        setChat({ ...before, answers, editing, messages: [...asked, { from: "agent", text: reply }] });
        return;
      }
      if (result.disabled) setAiOff(true);
      fallBack(before, asked, text, isAnswer, result.message, !!result.aiUnavailable);
    } catch {
      fallBack(before, asked, text, isAnswer, "I couldn't reach the server.", false);
    } finally {
      setBusy(null);
    }
  };

  const fallBack = (before: Chat, asked: Message[], text: string, isAnswer: boolean, reason: string, aiUnavailable: boolean) => {
    const current = before.editing ? getStep(before.editing) : nextStep(before.answers);
    const result = aiUnavailable && isAnswer && current ? answerStep(current.id, text, before.answers) : null;
    const note = aiUnavailable ? `${reason} I'll use the step-by-step questions instead.` : reason;
    if (!result?.ok) {
      setInput(isAnswer ? text : "");
      const detail = result ? result.error : current?.question;
      setChat({ ...before, messages: [...asked, { from: "agent", text: [note, detail].filter(Boolean).join("\n\n") }] });
      return;
    }
    const answers = applyAnswer(before.answers, current!.id, result.value);
    const next = nextStep(answers);
    setChat({
      ...before,
      answers,
      editing: null,
      messages: [...asked, { from: "agent", text: `${note}\n\n${next ? next.question : REVIEW_MESSAGE}` }],
    });
  };

  const edit = (id: StepId) => {
    setInput(displayValue(chat.answers[id] || "") === chat.answers[id] ? chat.answers[id]! : "");
    setChat({ ...chat, editing: id, messages: [...chat.messages, { from: "agent", text: getStep(id).question }] });
  };

  const goBack = () => {
    if (chat.editing) {
      const next = nextStep(chat.answers);
      setInput("");
      setChat({ ...chat, editing: null, messages: [...chat.messages, { from: "agent", text: next ? next.question : REVIEW_MESSAGE }] });
      return;
    }
    const index = step ? steps.findIndex((s) => s.id === step.id) : steps.length;
    if (index > 0) edit(steps[index - 1].id);
  };

  const restart = () => {
    if (!chat.published && answeredCount > 0 && !confirm("Clear these answers and start over?")) return;
    setInput("");
    setChat(newChat());
  };

  const uploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy("upload");
    try {
      const data = new FormData();
      data.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: data });
      const result = await res.json();
      if (result.success && result.url) submit(result.url);
      else say({ from: "agent", text: result.error || "The upload failed. Please try again." });
    } catch {
      say({ from: "agent", text: "The upload failed. Please try again or paste an image link." });
    } finally {
      setBusy(null);
    }
  };

  const publish = async () => {
    setBusy("publish");
    try {
      const res = await fetch("/api/admin/event-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: chat.id, answers: chat.answers }),
      });
      const result = await res.json();
      if (result.success) {
        setChat({
          ...chat,
          published: true,
          messages: [...chat.messages, { from: "agent", text: `Done! "${chat.answers.title}" is now live on the website.` }],
        });
      } else {
        setChat({
          ...chat,
          editing: result.step || null,
          messages: [...chat.messages, { from: "agent", text: result.message || "The event was not published. Please try again." }],
        });
      }
    } catch {
      say({ from: "agent", text: "I couldn't reach the server. Your answers are saved here, so please try publishing again." });
    } finally {
      setBusy(null);
    }
  };

  const chips = [...(step?.options || [])];
  if (step?.id === "location" && chat.answers.format !== "In person") chips.push("Online (Zoom)");

  return (
    <div className="h-dvh flex flex-col bg-background text-foreground">
      <header className="bg-background/80 backdrop-blur-md border-b border-foreground/10 px-4 sm:px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/admin" aria-label="Back to admin dashboard" className="p-2 rounded-full border border-foreground/15 hover:bg-foreground/10 transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-bold">Event Listing Agent</h1>
              <p className="text-xs text-muted-foreground font-mono">
                {chat.published ? "Published" : reviewing ? "Ready to publish" : `${answeredCount} of ${steps.length} answered`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {!chat.published && (answeredCount > 0 || chat.editing) && (
              <Button size="sm" variant="outline" onClick={goBack} disabled={!!busy} className="rounded-full text-xs gap-1.5">
                <Undo2 className="w-3.5 h-3.5" /> {chat.editing ? "Cancel edit" : "Back"}
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={restart} disabled={!!busy} className="rounded-full text-xs gap-1.5">
              <RotateCcw className="w-3.5 h-3.5" /> {chat.published ? "New event" : "Start over"}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-4">
          <div role="log" aria-live="polite" className="space-y-4">
            {chat.messages.map((m, i) => (
              <div key={i} className={`flex gap-3 ${m.from === "user" ? "justify-end" : ""}`}>
                {m.from === "agent" && (
                  <div className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4" aria-hidden="true" />
                  </div>
                )}
                <p
                  className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-line break-words ${
                    m.from === "user" ? "bg-foreground text-background" : "bg-foreground/5 border border-foreground/10"
                  }`}
                >
                  {m.text}
                </p>
              </div>
            ))}
          </div>

          {busy === "ai" && (
            <p role="status" className="flex items-center gap-2 pl-11 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Thinking...
            </p>
          )}

          {reviewing && (
            <section aria-label="Event details" className="border border-foreground/15 rounded-2xl overflow-hidden">
              {chat.answers.imageUrl && (
                <img src={chat.answers.imageUrl} alt="Event banner" className="w-full h-44 object-cover" />
              )}
              <dl className="divide-y divide-foreground/10">
                {steps.map((s) => (
                  <div key={s.id} className="flex items-start gap-3 px-4 py-3 text-sm">
                    <dt className="w-28 flex-shrink-0 text-muted-foreground">{s.label}</dt>
                    <dd className="flex-1 min-w-0 whitespace-pre-line break-words">
                      {displayValue(chat.answers[s.id] || "") || <span className="text-muted-foreground">Not added</span>}
                    </dd>
                    <button
                      type="button"
                      onClick={() => edit(s.id)}
                      disabled={!!busy}
                      aria-label={`Change ${s.label.toLowerCase()}`}
                      className="p-1.5 rounded-full hover:bg-foreground/10 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </dl>
              <div className="p-4 border-t border-foreground/10">
                <Button onClick={publish} disabled={!!busy} className="w-full h-11 rounded-xl gap-2">
                  {busy === "publish" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {busy === "publish" ? "Publishing..." : "Publish to website"}
                </Button>
              </div>
            </section>
          )}

          {chat.published && (
            <div className="flex flex-wrap items-center gap-3 pl-11">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" aria-hidden="true" />
              <Button asChild size="sm" className="rounded-full">
                <Link href={`/events/${chat.id}`} target="_blank">View event page</Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="rounded-full">
                <Link href="/admin/events">Manage events</Link>
              </Button>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </main>

      {(step || (reviewing && !aiOff)) && (
        <footer className="border-t border-foreground/10 px-4 sm:px-6 py-4">
          <div className="max-w-3xl mx-auto space-y-3">
            <div className="flex flex-wrap gap-2 empty:hidden">
              {chips.map((option) => (
                <Button key={option} type="button" size="sm" variant="outline" disabled={!!busy} onClick={() => submit(option)} className="rounded-full text-xs">
                  {option}
                </Button>
              ))}
              {step?.id === "meetingLink" && (
                <Button type="button" size="sm" variant="outline" onClick={() => submit(DEFAULT_MEETING_LINK)} className="rounded-full text-xs">
                  Use our usual Zoom link
                </Button>
              )}
              {step?.id === "imageUrl" && (
                <label className="cursor-pointer inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-foreground/15 text-xs font-medium hover:bg-foreground/10 focus-within:ring-2 focus-within:ring-foreground/40 transition-colors">
                  {busy === "upload" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  {busy === "upload" ? "Uploading..." : "Upload image"}
                  <input type="file" accept="image/*" disabled={!!busy} onChange={uploadImage} className="sr-only" />
                </label>
              )}
              {!aiOff && (step?.id === "description" || step?.id === "fullDescription") && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!!busy}
                  onClick={() => ask(`Write the ${step.label.toLowerCase()} for me.`, false)}
                  className="rounded-full text-xs gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Write it for me
                </Button>
              )}
              {step?.optional && (
                <Button type="button" size="sm" variant="ghost" disabled={!!busy} onClick={() => submit("")} className="rounded-full text-xs">
                  Skip
                </Button>
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(input);
              }}
              className="flex items-end gap-2"
            >
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                rows={step?.multiline || (!aiOff && answeredCount === 0) ? 4 : 1}
                aria-label={step?.label || "Message"}
                disabled={busy === "ai"}
                placeholder={
                  !aiOff && answeredCount === 0
                    ? "e.g. Free online workshop on quantum basics, 15 Jan, 7 to 8:30 pm, with Dr. A. Rao"
                    : step?.placeholder || (step ? "Type your answer..." : "Ask for a change, e.g. move it to 6 pm")
                }
                className="flex-1 resize-none px-4 py-2.5 rounded-xl border border-foreground/15 bg-background text-base sm:text-sm focus:outline-none focus:border-foreground/50 transition-colors"
              />
              <Button type="submit" aria-label="Send answer" disabled={!!busy || !input.trim()} className="h-11 w-11 p-0 rounded-xl">
                <Send className="w-4 h-4" />
              </Button>
            </form>
            {(step?.multiline || (!aiOff && answeredCount === 0)) && <p className="text-xs text-muted-foreground">Press Shift + Enter for a new line.</p>}
          </div>
        </footer>
      )}
    </div>
  );
}
