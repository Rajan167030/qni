"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, CheckCircle2, Copy, ExternalLink, Loader2, MessageCircle, RefreshCw, Trash2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SPEAKER_STATUSES, type SpeakerStatus, type SpeakerSubmission } from "@/lib/speaker-form";

const STATUS_STYLE: Record<SpeakerStatus, string> = {
  New: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
  Accepted: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  Declined: "bg-foreground/10 text-foreground/60 border-foreground/15",
};

export default function AdminSpeakersPage() {
  const router = useRouter();
  const [items, setItems] = useState<SpeakerSubmission[]>([]);
  const [filter, setFilter] = useState<SpeakerStatus | "All">("All");
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [formUrl, setFormUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/speakers", { cache: "no-store" });
      const result = await res.json();
      if (result.success) {
        setItems(result.data);
        setError("");
      } else {
        setError(result.message);
      }
    } catch {
      setError("Couldn't load the speakers. Please refresh.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (localStorage.getItem("qni_admin_authenticated") !== "true") {
      router.push("/admin");
      return;
    }
    setFormUrl(`${window.location.origin}/speaker`);
    load();
  }, [router, load]);

  const change = async (id: string, request: () => Promise<Response>) => {
    setBusyId(id);
    try {
      const result = await (await request()).json();
      if (result.success) await load();
      else setError(result.message);
    } catch {
      setError("That change wasn't saved. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const setStatus = (id: string, status: SpeakerStatus) =>
    change(id, () =>
      fetch("/api/speakers", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) })
    );

  const remove = (item: SpeakerSubmission) => {
    if (!confirm(`Permanently delete ${item.name}'s details?`)) return;
    change(item.id, () => fetch(`/api/speakers?id=${encodeURIComponent(item.id)}`, { method: "DELETE" }));
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(formUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy automatically. Please select the link and copy it.");
    }
  };

  const shareText = `Hi! We'd love to have you speak at a Quantum Nexus Global event. Please fill in this short form: ${formUrl}`;
  const visible = filter === "All" ? items : items.filter((i) => i.status === filter);
  const count = (f: SpeakerStatus | "All") => (f === "All" ? items.length : items.filter((i) => i.status === f).length);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-foreground/10 px-4 sm:px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link href="/admin" aria-label="Back to admin dashboard" className="p-2 rounded-full border border-foreground/15 hover:bg-foreground/10 transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <h1 className="font-display text-2xl font-bold">Speakers</h1>
          </div>
          <Button size="sm" variant="outline" onClick={load} disabled={isLoading} className="rounded-full text-xs gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <section className="p-5 rounded-2xl border border-foreground/15 bg-foreground/[0.03] space-y-3">
          <div>
            <h2 className="font-semibold">Speaker form link</h2>
            <p className="text-sm text-muted-foreground">Send this to anyone you want to invite. They don&apos;t need an account.</p>
          </div>
          <p className="px-4 py-2.5 rounded-xl border border-foreground/15 bg-background text-sm font-mono break-all select-all">{formUrl}</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={copyLink} className="rounded-full gap-1.5">
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} {copied ? "Copied" : "Copy link"}
            </Button>
            <Button asChild size="sm" variant="outline" className="rounded-full gap-1.5">
              <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-3.5 h-3.5" /> Share on WhatsApp
              </a>
            </Button>
            <Button asChild size="sm" variant="outline" className="rounded-full gap-1.5">
              <a href="/speaker" target="_blank">
                <ExternalLink className="w-3.5 h-3.5" /> Open form
              </a>
            </Button>
          </div>
        </section>

        {error && (
          <p role="alert" className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-sm text-rose-700 dark:text-rose-400">{error}</p>
        )}

        <div className="flex flex-wrap gap-2">
          {(["All", ...SPEAKER_STATUSES] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                filter === f ? "bg-foreground text-background border-foreground" : "border-foreground/15 text-foreground/70 hover:border-foreground/40"
              }`}
            >
              {f} ({count(f)})
            </button>
          ))}
        </div>

        {isLoading && items.length === 0 ? (
          <p className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading speakers...
          </p>
        ) : visible.length === 0 ? (
          !error && (
            <p className="text-center py-16 text-sm text-muted-foreground">
              {items.length === 0 ? "No speakers yet. Share the link above to invite some." : `No ${filter.toLowerCase()} speakers.`}
            </p>
          )
        ) : (
          <ul className="space-y-4">
            {visible.map((item) => (
              <li key={item.id} className="p-5 rounded-2xl border border-foreground/15 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-lg font-bold break-words min-w-0">{item.name}</h3>
                  <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${STATUS_STYLE[item.status]}`}>{item.status}</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(item.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </span>
                </div>
                <p className="text-sm break-words">{item.topic}</p>
                <div className="text-sm text-muted-foreground space-y-1 break-words">
                  {item.affiliation && <p>{item.affiliation}</p>}
                  <p><a href={`mailto:${item.email}`} className="underline underline-offset-2 hover:text-foreground">{item.email}</a></p>
                  {item.link && (
                    <p><a href={item.link} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">{item.link}</a></p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {item.status !== "Accepted" && (
                    <Button size="sm" variant="outline" disabled={!!busyId} onClick={() => setStatus(item.id, "Accepted")} className="rounded-full text-xs gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                    </Button>
                  )}
                  {item.status !== "Declined" && (
                    <Button size="sm" variant="outline" disabled={!!busyId} onClick={() => setStatus(item.id, "Declined")} className="rounded-full text-xs gap-1.5">
                      <XCircle className="w-3.5 h-3.5" /> Decline
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" disabled={!!busyId} onClick={() => remove(item)} className="rounded-full text-xs gap-1.5 text-rose-600 dark:text-rose-400">
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
