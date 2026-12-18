"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, RefreshCw, CheckCircle2, XCircle, Trash2, Loader2, Star,
  ExternalLink, Download, Search, ChevronDown, ChevronUp, Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type Status = "Pending" | "Shortlisted" | "Accepted" | "Rejected";

interface WinterSchoolApplication {
  id: string;
  fullName: string;
  email: string;
  country: string;
  institution: string;
  academicStatus: string;
  academicStatusOther?: string;
  fieldOfStudy: string;
  quantumExperience: string;
  aiMlExperience: string;
  tools: string[];
  toolsOther?: string;
  primaryInterest: string;
  whyInterested: string;
  hopesToGain: string;
  winternshipInterest: string;
  linkedinUrl?: string;
  githubUrl?: string;
  howDidYouHear: string;
  howDidYouHearOther?: string;
  additionalComments?: string;
  status: Status;
  createdAt: string;
}

const FILTERS = ["all", "Pending", "Shortlisted", "Accepted", "Rejected"] as const;
type Filter = (typeof FILTERS)[number];

const STATUS_STYLE: Record<Status, string> = {
  Pending: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
  Shortlisted: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border-cyan-500/30",
  Accepted: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  Rejected: "bg-foreground/10 text-foreground/50 border-foreground/15",
};

const CSV_COLUMNS: Array<[string, (a: WinterSchoolApplication) => string]> = [
  ["Submitted", (a) => new Date(a.createdAt).toISOString()],
  ["Status", (a) => a.status],
  ["Full Name", (a) => a.fullName],
  ["Email", (a) => a.email],
  ["Country", (a) => a.country],
  ["Institution", (a) => a.institution],
  ["Academic Status", (a) => withOther(a.academicStatus, a.academicStatusOther)],
  ["Field of Study", (a) => a.fieldOfStudy],
  ["Quantum Experience", (a) => a.quantumExperience],
  ["AI/ML Experience", (a) => a.aiMlExperience],
  ["Tools", (a) => [...a.tools.filter((t) => t !== "Other"), a.toolsOther].filter(Boolean).join("; ")],
  ["Primary Interest", (a) => a.primaryInterest],
  ["Why Interested", (a) => a.whyInterested],
  ["Hopes to Gain", (a) => a.hopesToGain],
  ["Winternship Interest", (a) => a.winternshipInterest],
  ["LinkedIn", (a) => a.linkedinUrl || ""],
  ["GitHub", (a) => a.githubUrl || ""],
  ["How Did You Hear", (a) => withOther(a.howDidYouHear, a.howDidYouHearOther)],
  ["Additional Comments", (a) => a.additionalComments || ""],
];

function withOther(value: string, other?: string) {
  return value === "Other" && other ? `Other: ${other}` : value;
}

function csvCell(value: string) {
  // Prefix formula-like values so spreadsheet apps don't execute them.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadCsv(rows: WinterSchoolApplication[]) {
  const lines = [
    CSV_COLUMNS.map(([h]) => csvCell(h)).join(","),
    ...rows.map((r) => CSV_COLUMNS.map(([, get]) => csvCell(get(r))).join(",")),
  ];
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `winter-school-applications-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function Detail({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="text-sm text-foreground/85 mt-0.5 whitespace-pre-wrap break-words">{value}</p>
    </div>
  );
}

export default function AdminWinterSchoolPage() {
  const router = useRouter();
  const [items, setItems] = useState<WinterSchoolApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (localStorage.getItem("qni_admin_authenticated") !== "true") router.push("/admin");
  }, [router]);

  const loadItems = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const res = await fetch("/api/winter-school", { cache: "no-store" });
      if (res.status === 401) {
        localStorage.removeItem("qni_admin_authenticated");
        router.push("/admin");
        return;
      }
      const data = await res.json();
      if (data.success) setItems(data.data);
      else setError(data.error || "Could not load applications.");
    } catch {
      setError("Network error while loading applications.");
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const updateStatus = async (id: string, status: Status) => {
    setBusyId(id);
    try {
      const res = await fetch("/api/winter-school", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) setItems((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
      else setError("Could not update status. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: WinterSchoolApplication) => {
    if (!confirm(`Permanently delete the application from ${item.fullName}?`)) return;
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/winter-school?id=${encodeURIComponent(item.id)}`, { method: "DELETE" });
      if (res.ok) setItems((prev) => prev.filter((i) => i.id !== item.id));
      else setError("Could not delete application. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: items.length, Pending: 0, Shortlisted: 0, Accepted: 0, Rejected: 0 };
    for (const i of items) c[i.status] += 1;
    return c;
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => {
      if (filter !== "all" && i.status !== filter) return false;
      if (!q) return true;
      return [i.fullName, i.email, i.institution, i.country, i.fieldOfStudy]
        .some((v) => v?.toLowerCase().includes(q));
    });
  }, [items, filter, query]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-foreground/10 px-6 lg:px-12 py-4">
        <div className="max-w-[1100px] mx-auto flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="p-2 rounded-full border border-foreground/15 hover:bg-foreground/10 text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="font-display text-2xl font-bold flex items-center gap-2">
                Winter School Applications
                <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                  Admin
                </span>
              </h1>
              <p className="text-xs text-muted-foreground font-mono">
                QuantumXAI Winter School · submitted via /winter-school
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm" variant="outline" disabled={filtered.length === 0}
              onClick={() => downloadCsv(filtered)}
              className="rounded-full text-xs gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV ({filtered.length})
            </Button>
            <Button size="sm" variant="outline" onClick={loadItems} className="rounded-full text-xs gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-[1100px] mx-auto px-6 lg:px-12 py-8 space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold uppercase border transition-all ${
                  filter === f
                    ? "bg-foreground text-background border-foreground"
                    : "border-foreground/15 text-foreground/60 hover:border-foreground/30"
                }`}
              >
                {f} ({counts[f]})
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email, institution…"
              className="w-full h-9 pl-8 pr-3 rounded-full border border-foreground/15 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3 text-sm text-rose-600">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading applications...
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground font-mono text-sm">
            No {filter !== "all" ? filter.toLowerCase() : ""} applications{query ? " match your search" : ""}.
          </div>
        ) : (
          <div className="grid gap-4">
            {filtered.map((item) => {
              const isOpen = expanded === item.id;
              const busy = busyId === item.id;
              return (
                <div key={item.id} className="p-5 rounded-2xl border border-foreground/15 bg-background flex flex-col gap-3 shadow-sm">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className={`text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full font-semibold border ${STATUS_STYLE[item.status]}`}>
                          {item.status}
                        </span>
                        <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-foreground/10 text-foreground font-semibold">
                          {item.primaryInterest}
                        </span>
                        {item.winternshipInterest === "Yes" && (
                          <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-purple-500/15 text-purple-700 dark:text-purple-400 border border-purple-500/30 font-semibold">
                            Winternship
                          </span>
                        )}
                        <span className="text-[11px] font-mono text-muted-foreground inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(item.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="font-display font-bold text-foreground">{item.fullName}</p>
                      <p className="text-xs text-muted-foreground break-all">
                        <a href={`mailto:${item.email}`} className="hover:underline">{item.email}</a> · {item.country}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {withOther(item.academicStatus, item.academicStatusOther)} · {item.fieldOfStudy} · {item.institution}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        {item.linkedinUrl && (
                          <a href={item.linkedinUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-cyan-600 dark:text-cyan-400 hover:underline">
                            <ExternalLink className="w-3 h-3" /> LinkedIn
                          </a>
                        )}
                        {item.githubUrl && (
                          <a href={item.githubUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-cyan-600 dark:text-cyan-400 hover:underline">
                            <ExternalLink className="w-3 h-3" /> GitHub
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      {item.status !== "Shortlisted" && (
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => updateStatus(item.id, "Shortlisted")}
                          className="rounded-full h-8 px-3 gap-1 text-xs hover:border-cyan-500/40 hover:text-cyan-600">
                          <Star className="w-3.5 h-3.5" /> Shortlist
                        </Button>
                      )}
                      {item.status !== "Accepted" && (
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => updateStatus(item.id, "Accepted")}
                          className="rounded-full h-8 px-3 gap-1 text-xs hover:border-emerald-500/40 hover:text-emerald-600">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                        </Button>
                      )}
                      {item.status !== "Rejected" && (
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => updateStatus(item.id, "Rejected")}
                          className="rounded-full h-8 px-3 gap-1 text-xs hover:border-rose-500/40 hover:text-rose-500">
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" disabled={busy} onClick={() => handleDelete(item)}
                        aria-label={`Delete application from ${item.fullName}`}
                        className="rounded-full h-8 px-3 gap-1 text-xs text-rose-500 hover:text-rose-600 hover:bg-rose-500/10">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : item.id)}
                    aria-expanded={isOpen}
                    className="self-start inline-flex items-center gap-1 text-xs font-mono text-muted-foreground hover:text-foreground"
                  >
                    {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    {isOpen ? "Hide full application" : "View full application"}
                  </button>

                  {isOpen && (
                    <div className="grid sm:grid-cols-2 gap-4 border-t border-foreground/10 pt-4">
                      <Detail label="Quantum computing experience" value={item.quantumExperience} />
                      <Detail label="AI / ML experience" value={item.aiMlExperience} />
                      <Detail
                        label="Languages & tools"
                        value={[...item.tools.filter((t) => t !== "Other"), item.toolsOther && `Other: ${item.toolsOther}`].filter(Boolean).join(", ")}
                      />
                      <Detail label="How they heard about us" value={withOther(item.howDidYouHear, item.howDidYouHearOther)} />
                      <div className="sm:col-span-2"><Detail label="Why interested" value={item.whyInterested} /></div>
                      <div className="sm:col-span-2"><Detail label="Hopes to gain" value={item.hopesToGain} /></div>
                      <div className="sm:col-span-2"><Detail label="Additional comments" value={item.additionalComments} /></div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
