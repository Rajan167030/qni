'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  GraduationCap,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  Send,
  AlertTriangle,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface WinterSchoolApplicant {
  _id: string;
  schemaVersion: number;
  name: string;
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
  createdAt: string | null;
  lastEmailedAt: string | null;
  emailStatus: 'sent' | 'not_sent';
}

interface SendFailure {
  id: string;
  email: string;
  reason: string;
}

interface SendSummary {
  sentCount: number;
  failedCount: number;
  failures: SendFailure[];
}

interface ConfirmationRetryFailure {
  registrationId: string;
  email: string;
  error: string;
}

interface ConfirmationRetrySummary {
  succeeded: number;
  failed: number;
  errors: ConfirmationRetryFailure[];
}

type EmailFilter = 'all' | 'not_sent' | 'sent';

function formatTimestamp(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isSafeHttpUrl(url?: string): boolean {
  return Boolean(url && /^https?:\/\//i.test(url.trim()));
}

function personalizePreview(text: string, fullName?: string): string {
  const safeName = fullName?.trim() || 'there';
  return text.replace(/\{\{\s*name\s*\}\}/gi, safeName);
}

export default function AdminWinterSchoolApplicantsPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [applicants, setApplicants] = useState<WinterSchoolApplicant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Filter & selection state
  const [searchQuery, setSearchQuery] = useState('');
  const [emailFilter, setEmailFilter] = useState<EmailFilter>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Detail modal state
  const [detailApplicant, setDetailApplicant] = useState<WinterSchoolApplicant | null>(null);

  // Email composer modal state
  const [composerOpen, setComposerOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [confirmingSend, setConfirmingSend] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [sendSummary, setSendSummary] = useState<SendSummary | null>(null);

  const [retryEligibleCount, setRetryEligibleCount] = useState<number | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryProgress, setRetryProgress] = useState('');
  const [retryError, setRetryError] = useState('');
  const [retrySummary, setRetrySummary] = useState<ConfirmationRetrySummary | null>(null);
  const retryGuard = useRef(false);

  const refreshRetryEligibleCount = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/winter-school-applicants/retry-confirmation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dryRun: true }),
      });
      if (!res.ok) {
        setRetryEligibleCount(null);
        return;
      }
      const data = await res.json();
      if (typeof data.eligible === 'number') {
        setRetryEligibleCount(data.eligible);
      }
    } catch {
      setRetryEligibleCount(null);
    }
  }, []);

  const loadApplicants = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/admin/winter-school-applicants', { cache: 'no-store' });
      if (res.status === 401) {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('qni_admin_authenticated');
        }
        router.push('/admin');
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.success) {
        setLoadError(data.message || 'Failed to load Winter School applicants.');
        return;
      }
      setApplicants(Array.isArray(data.data) ? data.data : []);
      await refreshRetryEligibleCount();
    } catch {
      setLoadError('Unable to reach the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [router, refreshRetryEligibleCount]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/session', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (!data.authenticated) {
          if (typeof window !== 'undefined') {
            localStorage.removeItem('qni_admin_authenticated');
          }
          router.push('/admin');
          return;
        }
        if (typeof window !== 'undefined') {
          localStorage.setItem('qni_admin_authenticated', 'true');
        }
        setAuthChecked(true);
        loadApplicants();
      })
      .catch(() => {
        if (active) router.push('/admin');
      });

    return () => {
      active = false;
    };
  }, [router, loadApplicants]);

  const matchesSearch = useCallback(
    (applicant: WinterSchoolApplicant) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        applicant.fullName.toLowerCase().includes(q) ||
        applicant.email.toLowerCase().includes(q) ||
        applicant.institution.toLowerCase().includes(q) ||
        applicant.country.toLowerCase().includes(q) ||
        applicant.fieldOfStudy.toLowerCase().includes(q)
      );
    },
    [searchQuery]
  );

  const searchFilteredApplicants = useMemo(
    () => applicants.filter(matchesSearch),
    [applicants, matchesSearch]
  );

  const filteredApplicants = useMemo(() => {
    if (emailFilter === 'all') return searchFilteredApplicants;
    return searchFilteredApplicants.filter((a) => a.emailStatus === emailFilter);
  }, [searchFilteredApplicants, emailFilter]);

  const stats = useMemo(() => {
    const total = applicants.length;
    const sent = applicants.filter((a) => a.emailStatus === 'sent').length;
    const notSent = total - sent;
    const winternshipYes = applicants.filter((a) => a.winternshipInterest === 'Yes').length;
    return { total, sent, notSent, winternshipYes };
  }, [applicants]);

  const visibleIds = useMemo(
    () => filteredApplicants.map((a) => a._id),
    [filteredApplicants]
  );

  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));
  const someVisibleSelected =
    visibleIds.some((id) => selectedIds.has(id)) && !allVisibleSelected;

  const selectedApplicants = useMemo(
    () => applicants.filter((a) => selectedIds.has(a._id)),
    [applicants, selectedIds]
  );

  const toggleSelectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        visibleIds.forEach((id) => next.delete(id));
      } else {
        visibleIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectUnsentOnly = () => {
    const unsentIds = searchFilteredApplicants
      .filter((a) => a.emailStatus !== 'sent')
      .map((a) => a._id);
    setSelectedIds(new Set(unsentIds));
    if (emailFilter === 'sent') {
      setEmailFilter('not_sent');
    }
  };

  const openComposer = () => {
    if (selectedIds.size === 0) return;
    setConfirmingSend(false);
    setSendError('');
    setSendSummary(null);
    setComposerOpen(true);
  };

  const handleComposerOpenChange = (open: boolean) => {
    if (isSending) return;
    setComposerOpen(open);
    if (!open) {
      setConfirmingSend(false);
      setSendError('');
    }
  };

  const handleReviewBeforeSend = (e: React.FormEvent) => {
    e.preventDefault();
    setSendError('');
    setSendSummary(null);
    if (selectedApplicants.length === 0) {
      setSendError('Please select at least one recipient.');
      return;
    }
    if (!subject.trim() || !body.trim()) {
      setSendError('Both Subject and Message Body are required.');
      return;
    }
    setConfirmingSend(true);
  };

  const handleConfirmedSend = async () => {
    if (selectedApplicants.length === 0 || !subject.trim() || !body.trim()) return;

    setIsSending(true);
    setSendError('');
    try {
      const recipientIds = selectedApplicants.map((a) => a._id);
      const res = await fetch('/api/admin/winter-school-applicants/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientIds,
          subject: subject.trim(),
          body: body.trim(),
        }),
      });

      if (res.status === 401) {
        router.push('/admin');
        return;
      }

      const data = await res.json();
      if (!res.ok && typeof data.sentCount !== 'number') {
        setSendError(data.message || 'Failed to send emails.');
        setConfirmingSend(false);
        return;
      }

      const failures: SendFailure[] = Array.isArray(data.failures) ? data.failures : [];
      const failedIds = new Set(failures.map((f) => f.id));

      setSendSummary({
        sentCount: Number(data.sentCount) || 0,
        failedCount: Number(data.failedCount) || 0,
        failures,
      });
      setConfirmingSend(false);

      // Keep only failed recipients selected so retrying is effortless.
      setSelectedIds(failedIds);

      await loadApplicants();
    } catch {
      setSendError('Network error while dispatching emails. Please verify status by refreshing.');
      setConfirmingSend(false);
    } finally {
      setIsSending(false);
    }
  };

  const handleRetryConfirmationEmails = async () => {
    if (retryGuard.current) return;
    retryGuard.current = true;
    setIsRetrying(true);
    setRetryProgress('');
    setRetryError('');
    setRetrySummary(null);

    let refreshAfterRun = false;
    let stoppedEarly = false;
    const totals = { succeeded: 0, failed: 0, errors: [] as ConfirmationRetryFailure[] };

    try {
      const dryRunResponse = await fetch(
        '/api/admin/winter-school-applicants/retry-confirmation',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dryRun: true }),
        }
      );
      if (dryRunResponse.status === 401) {
        router.push('/admin');
        return;
      }
      const dryRunData = await dryRunResponse.json();
      if (!dryRunResponse.ok || typeof dryRunData.eligible !== 'number') {
        throw new Error(dryRunData.message || 'Unable to check eligible registrations.');
      }

      const eligible = dryRunData.eligible;
      setRetryEligibleCount(eligible);
      if (eligible === 0) {
        setRetryProgress('There are no eligible confirmation emails to retry.');
        return;
      }
      if (
        !window.confirm(
          `Send confirmation emails to ${eligible} registrations (including ones registered before this feature existed)?`
        )
      ) {
        return;
      }

      refreshAfterRun = true;
      let afterId: string | undefined;
      let remaining = eligible;

      while (remaining > 0) {
        setRetryProgress(
          `Processed ${totals.succeeded + totals.failed} of ${eligible}; ${remaining} remaining.`
        );
        const response = await fetch(
          '/api/admin/winter-school-applicants/retry-confirmation',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ afterId }),
            signal: AbortSignal.timeout(240_000),
          }
        );
        if (response.status === 401) {
          router.push('/admin');
          return;
        }
        const data = await response.json();
        if (
          !response.ok ||
          typeof data.attempted !== 'number' ||
          typeof data.succeeded !== 'number' ||
          typeof data.failed !== 'number' ||
          typeof data.remaining !== 'number'
        ) {
          throw new Error(data.message || 'A confirmation email batch failed.');
        }

        totals.succeeded += data.succeeded;
        totals.failed += data.failed;
        if (Array.isArray(data.errors)) {
          totals.errors.push(...data.errors);
          totals.errors = totals.errors.slice(0, 50);
        }
        setRetrySummary({ ...totals, errors: [...totals.errors] });

        if (data.attempted === 0 || !data.lastProcessedId) {
          remaining = data.remaining;
          stoppedEarly = remaining > 0;
          setRetryProgress(
            remaining > 0
              ? `Stopped because no registrations could be claimed; ${remaining} remain.`
              : 'Retry finished.'
          );
          break;
        }

        afterId = data.lastProcessedId;
        remaining = data.remaining;
        if (
          Array.isArray(data.errors) &&
          data.errors.some(
            (failure: ConfirmationRetryFailure) => /rate limit/i.test(failure.error)
          )
        ) {
          stoppedEarly = true;
          setRetryProgress('Stopped after the email provider rate limit was reached.');
          break;
        }
      }

      if (!stoppedEarly) {
        setRetryProgress('Retry finished.');
      }
    } catch (error: unknown) {
      setRetryError(
        error instanceof Error
          ? error.message
          : 'The retry request failed. Refresh to verify delivery status.'
      );
    } finally {
      if (refreshAfterRun) {
        await loadApplicants();
      }
      setIsRetrying(false);
      retryGuard.current = false;
    }
  };

  const copyEmail = (applicant: WinterSchoolApplicant) => {
    navigator.clipboard.writeText(applicant.email);
    setCopiedId(applicant._id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm font-mono text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Verifying admin session...</span>
        </div>
      </div>
    );
  }

  const alreadySentSelectedCount = selectedApplicants.filter(
    (a) => a.emailStatus === 'sent'
  ).length;

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-foreground/10 px-6 lg:px-12 py-4">
        <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="p-2 rounded-full border border-foreground/15 hover:bg-foreground/10 text-foreground transition-colors"
              aria-label="Back to Admin Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="font-display text-2xl font-bold flex items-center gap-2 flex-wrap">
                <GraduationCap className="w-6 h-6 text-indigo-500" />
                <span>Winter School Applicants</span>
                <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                  Admin
                </span>
              </h1>
              <p className="text-xs text-muted-foreground font-mono">
                QuantumXAI Winter School registrations &amp; targeted email outreach
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Button
              size="sm"
              variant="outline"
              onClick={loadApplicants}
              disabled={isLoading}
              className="rounded-full text-xs gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleRetryConfirmationEmails}
              disabled={isRetrying || retryEligibleCount === 0}
              className="rounded-full text-xs gap-1.5 border-amber-500/30 text-amber-700 dark:text-amber-400"
            >
              {isRetrying ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Mail className="w-3.5 h-3.5" />
              )}
              {isRetrying
                ? 'Retrying...'
                : `Retry Failed Emails${retryEligibleCount === null ? '' : ` (${retryEligibleCount})`}`}
            </Button>
            <Button
              size="sm"
              onClick={openComposer}
              disabled={selectedIds.size === 0}
              className="rounded-full text-xs gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              Send Email to Selected ({selectedIds.size})
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-6 lg:px-12 py-8 space-y-6">
        {(retryProgress || retryError || retrySummary) && (
          <section
            className="p-4 rounded-2xl border border-foreground/15 bg-foreground/[0.03] space-y-3"
            aria-live="polite"
          >
            {retryProgress && (
              <p className="text-sm font-mono text-foreground">{retryProgress}</p>
            )}
            {retryError && (
              <p className="text-sm text-rose-600 dark:text-rose-400 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {retryError}
              </p>
            )}
            {retrySummary && (
              <>
                <p className="text-sm font-semibold">
                  {retrySummary.succeeded} succeeded · {retrySummary.failed} failed
                </p>
                {retrySummary.errors.length > 0 && (
                  <ul className="space-y-1 text-xs font-mono text-rose-600 dark:text-rose-400">
                    {retrySummary.errors.map((failure) => (
                      <li key={`${failure.registrationId}-${failure.error}`}>
                        {failure.email || failure.registrationId}: {failure.error}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </section>
        )}

        {/* Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl border border-foreground/15 bg-foreground/5 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="font-mono text-[11px] uppercase tracking-wider">Total Applicants</span>
              <Users className="w-3.5 h-3.5 text-indigo-500" />
            </div>
            <p className="font-display text-2xl font-bold text-foreground">{stats.total}</p>
            <p className="text-[11px] font-mono text-muted-foreground">Stored in MongoDB</p>
          </div>

          <div className="p-4 rounded-2xl border border-foreground/15 bg-foreground/5 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="font-mono text-[11px] uppercase tracking-wider">Email Sent</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <p className="font-display text-2xl font-bold text-foreground">{stats.sent}</p>
            <p className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">Delivered via SMTP</p>
          </div>

          <div className="p-4 rounded-2xl border border-foreground/15 bg-foreground/5 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="font-mono text-[11px] uppercase tracking-wider">Not Sent</span>
              <Clock className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <p className="font-display text-2xl font-bold text-foreground">{stats.notSent}</p>
            <p className="text-[11px] font-mono text-amber-600 dark:text-amber-400">Awaiting outreach</p>
          </div>

          <div className="p-4 rounded-2xl border border-foreground/15 bg-foreground/5 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="font-mono text-[11px] uppercase tracking-wider">Winternship</span>
              <GraduationCap className="w-3.5 h-3.5 text-cyan-500" />
            </div>
            <p className="font-display text-2xl font-bold text-foreground">{stats.winternshipYes}</p>
            <p className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400">Interested in research</p>
          </div>
        </div>

        {/* Search, Filter & Multi-Select Toolbar */}
        <div className="p-4 rounded-2xl border border-foreground/15 bg-foreground/[0.03] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, email, institution, or country..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-foreground/15 bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-foreground/40"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { key: 'all', label: `All (${searchFilteredApplicants.length})` },
                  {
                    key: 'not_sent',
                    label: `Not Sent (${searchFilteredApplicants.filter((a) => a.emailStatus !== 'sent').length})`,
                  },
                  {
                    key: 'sent',
                    label: `Sent (${searchFilteredApplicants.filter((a) => a.emailStatus === 'sent').length})`,
                  },
                ] as const
              ).map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setEmailFilter(key)}
                  className={`px-3 py-1.5 rounded-full text-xs font-mono font-semibold border transition-all ${
                    emailFilter === key
                      ? 'bg-foreground text-background border-foreground'
                      : 'border-foreground/15 text-foreground/70 hover:border-foreground/30'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleSelectUnsentOnly}
              disabled={searchFilteredApplicants.every((a) => a.emailStatus === 'sent')}
              className="rounded-xl text-xs gap-1.5 border-amber-500/30 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10"
            >
              <Mail className="w-3.5 h-3.5" />
              Select Unsent Only
            </Button>

            {selectedIds.size > 0 && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setSelectedIds(new Set())}
                className="rounded-xl text-xs gap-1 text-muted-foreground hover:text-foreground"
              >
                <X className="w-3.5 h-3.5" />
                Clear ({selectedIds.size})
              </Button>
            )}
          </div>
        </div>

        {/* Load error */}
        {loadError && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{loadError}</span>
            </div>
            <Button size="sm" variant="outline" onClick={loadApplicants} className="rounded-xl text-xs">
              Retry
            </Button>
          </div>
        )}

        {/* Applicants Table */}
        <div className="rounded-3xl border border-foreground/15 bg-background overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-foreground/5 text-xs font-mono uppercase tracking-wider text-muted-foreground border-b border-foreground/10">
                <tr>
                  <th className="p-4 w-11">
                    <Checkbox
                      aria-label="Select all visible applicants"
                      checked={
                        allVisibleSelected
                          ? true
                          : someVisibleSelected
                            ? 'indeterminate'
                            : false
                      }
                      onCheckedChange={toggleSelectAllVisible}
                      disabled={visibleIds.length === 0}
                    />
                  </th>
                  <th className="p-4">Applicant</th>
                  <th className="p-4">Institution &amp; Academic</th>
                  <th className="p-4">Track &amp; Experience</th>
                  <th className="p-4">Applied</th>
                  <th className="p-4">Email Status</th>
                  <th className="p-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-foreground/10">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="p-12 text-center text-xs font-mono text-muted-foreground">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Loading Winter School applicants...
                      </span>
                    </td>
                  </tr>
                ) : filteredApplicants.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-12 text-center text-xs font-mono text-muted-foreground">
                      {applicants.length === 0
                        ? 'No Winter School registrations yet.'
                        : 'No applicants match the current search or filter.'}
                    </td>
                  </tr>
                ) : (
                  filteredApplicants.map((applicant) => {
                    const isSelected = selectedIds.has(applicant._id);
                    const isSent = applicant.emailStatus === 'sent';
                    const academicLabel =
                      applicant.academicStatus === 'Other' && applicant.academicStatusOther
                        ? `${applicant.academicStatus} (${applicant.academicStatusOther})`
                        : applicant.academicStatus;

                    return (
                      <tr
                        key={applicant._id}
                        className={`transition-colors ${
                          isSelected
                            ? 'bg-indigo-500/[0.06] hover:bg-indigo-500/[0.09]'
                            : 'hover:bg-foreground/[0.02]'
                        }`}
                      >
                        <td className="p-4 align-top">
                          <Checkbox
                            aria-label={`Select ${applicant.fullName}`}
                            checked={isSelected}
                            onCheckedChange={() => toggleRow(applicant._id)}
                          />
                        </td>

                        <td className="p-4 align-top">
                          <p className="font-bold text-foreground">{applicant.fullName}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-xs text-muted-foreground font-mono">
                              {applicant.email}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyEmail(applicant)}
                              className="p-1 rounded hover:bg-foreground/10 text-muted-foreground hover:text-foreground transition-colors"
                              title="Copy email"
                            >
                              {copiedId === applicant._id ? (
                                <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                          <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
                            {applicant.country}
                          </p>
                        </td>

                        <td className="p-4 align-top max-w-[260px]">
                          <p className="font-medium text-foreground text-xs leading-snug">
                            {applicant.institution}
                          </p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {academicLabel} · {applicant.fieldOfStudy}
                          </p>
                        </td>

                        <td className="p-4 align-top">
                          <div className="flex items-center gap-1.5 flex-wrap mb-1">
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                              {applicant.primaryInterest}
                            </span>
                            {applicant.winternshipInterest === 'Yes' && (
                              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20">
                                Winternship
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-muted-foreground">
                            Q: {applicant.quantumExperience} · AI: {applicant.aiMlExperience}
                          </p>
                        </td>

                        <td className="p-4 align-top text-xs font-mono text-muted-foreground whitespace-nowrap">
                          {applicant.createdAt
                            ? new Date(applicant.createdAt).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })
                            : '—'}
                        </td>

                        <td className="p-4 align-top whitespace-nowrap">
                          {isSent ? (
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                                <CheckCircle2 className="w-3 h-3" />
                                Sent
                              </span>
                              <p className="text-[10px] font-mono text-muted-foreground">
                                {formatTimestamp(applicant.lastEmailedAt)}
                              </p>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/25">
                              <Clock className="w-3 h-3" />
                              Not Sent
                            </span>
                          )}
                        </td>

                        <td className="p-4 align-top text-right">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setDetailApplicant(applicant)}
                            className="h-8 px-3 rounded-full text-xs gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Applicant Full Details Modal */}
      <Dialog
        open={Boolean(detailApplicant)}
        onOpenChange={(open) => {
          if (!open) setDetailApplicant(null);
        }}
      >
        <DialogContent className="rounded-3xl border-foreground/15 bg-background sm:max-w-2xl max-h-[88vh] overflow-y-auto p-6 sm:p-8">
          {detailApplicant && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-2xl font-bold">
                  {detailApplicant.fullName}
                </DialogTitle>
                <DialogDescription className="font-mono text-xs">
                  {detailApplicant.email} · {detailApplicant.country}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm pt-2">
                <div className="grid sm:grid-cols-2 gap-3 p-4 rounded-2xl border border-foreground/10 bg-foreground/[0.03] text-xs">
                  <div>
                    <span className="font-mono text-muted-foreground block uppercase text-[10px]">Institution</span>
                    <span className="font-semibold text-foreground">{detailApplicant.institution}</span>
                  </div>
                  <div>
                    <span className="font-mono text-muted-foreground block uppercase text-[10px]">Academic Status</span>
                    <span className="font-semibold text-foreground">
                      {detailApplicant.academicStatus}
                      {detailApplicant.academicStatusOther ? ` (${detailApplicant.academicStatusOther})` : ''}
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-muted-foreground block uppercase text-[10px]">Field of Study</span>
                    <span className="font-semibold text-foreground">{detailApplicant.fieldOfStudy}</span>
                  </div>
                  <div>
                    <span className="font-mono text-muted-foreground block uppercase text-[10px]">Primary Track</span>
                    <span className="font-semibold text-foreground">{detailApplicant.primaryInterest}</span>
                  </div>
                  <div>
                    <span className="font-mono text-muted-foreground block uppercase text-[10px]">Quantum Experience</span>
                    <span className="font-semibold text-foreground">{detailApplicant.quantumExperience}</span>
                  </div>
                  <div>
                    <span className="font-mono text-muted-foreground block uppercase text-[10px]">AI/ML Experience</span>
                    <span className="font-semibold text-foreground">{detailApplicant.aiMlExperience}</span>
                  </div>
                  <div>
                    <span className="font-mono text-muted-foreground block uppercase text-[10px]">Winternship Interest</span>
                    <span className="font-semibold text-foreground">{detailApplicant.winternshipInterest}</span>
                  </div>
                  <div>
                    <span className="font-mono text-muted-foreground block uppercase text-[10px]">How Did You Hear</span>
                    <span className="font-semibold text-foreground">
                      {detailApplicant.howDidYouHear}
                      {detailApplicant.howDidYouHearOther ? ` (${detailApplicant.howDidYouHearOther})` : ''}
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-muted-foreground block uppercase text-[10px]">Submitted At</span>
                    <span className="font-semibold text-foreground">{formatTimestamp(detailApplicant.createdAt)}</span>
                  </div>
                  <div>
                    <span className="font-mono text-muted-foreground block uppercase text-[10px]">Email Delivery</span>
                    <span className="font-semibold text-foreground">
                      {detailApplicant.emailStatus === 'sent'
                        ? `Sent (${formatTimestamp(detailApplicant.lastEmailedAt)})`
                        : 'Not Sent'}
                    </span>
                  </div>
                </div>

                <div>
                  <p className="font-mono text-[11px] uppercase text-muted-foreground mb-1.5">Tools &amp; Languages</p>
                  <div className="flex flex-wrap gap-1.5">
                    {detailApplicant.tools.map((tool) => (
                      <span
                        key={tool}
                        className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-foreground/10 text-foreground"
                      >
                        {tool === 'Other' && detailApplicant.toolsOther
                          ? `Other: ${detailApplicant.toolsOther}`
                          : tool}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="font-mono text-[11px] uppercase text-muted-foreground mb-1">Why Interested</p>
                  <p className="text-sm text-foreground/90 whitespace-pre-wrap rounded-xl border border-foreground/10 bg-foreground/[0.02] p-3">
                    {detailApplicant.whyInterested}
                  </p>
                </div>

                <div>
                  <p className="font-mono text-[11px] uppercase text-muted-foreground mb-1">Hopes to Gain</p>
                  <p className="text-sm text-foreground/90 whitespace-pre-wrap rounded-xl border border-foreground/10 bg-foreground/[0.02] p-3">
                    {detailApplicant.hopesToGain}
                  </p>
                </div>

                {detailApplicant.additionalComments && (
                  <div>
                    <p className="font-mono text-[11px] uppercase text-muted-foreground mb-1">Additional Comments</p>
                    <p className="text-sm text-foreground/90 whitespace-pre-wrap rounded-xl border border-foreground/10 bg-foreground/[0.02] p-3">
                      {detailApplicant.additionalComments}
                    </p>
                  </div>
                )}

                {(isSafeHttpUrl(detailApplicant.linkedinUrl) || isSafeHttpUrl(detailApplicant.githubUrl)) && (
                  <div className="flex items-center gap-4 pt-1 flex-wrap">
                    {isSafeHttpUrl(detailApplicant.linkedinUrl) && (
                      <a
                        href={detailApplicant.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> LinkedIn Profile
                      </a>
                    )}
                    {isSafeHttpUrl(detailApplicant.githubUrl) && (
                      <a
                        href={detailApplicant.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> GitHub Profile
                      </a>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Bulk Email Composer Modal */}
      <Dialog open={composerOpen} onOpenChange={handleComposerOpenChange}>
        <DialogContent className="rounded-3xl border-foreground/15 bg-background sm:max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-bold flex items-center gap-2">
              <Mail className="w-5 h-5 text-indigo-500" />
              <span>Compose Email to Winter School Applicants</span>
            </DialogTitle>
            <DialogDescription className="font-mono text-xs">
              Use <code className="px-1 py-0.5 rounded bg-foreground/10">{'{{name}}'}</code> anywhere in the subject or message to personalize with each applicant&apos;s full name.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 pt-2">
            {/* Recipients Preview */}
            <div className="p-4 rounded-2xl border border-foreground/15 bg-foreground/[0.03] space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-mono font-bold uppercase text-foreground">
                  Selected Recipients ({selectedApplicants.length})
                </span>
                {alreadySentSelectedCount > 0 && (
                  <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400">
                    {alreadySentSelectedCount} already emailed previously
                  </span>
                )}
              </div>

              <div className="max-h-28 overflow-y-auto flex flex-wrap gap-1.5">
                {selectedApplicants.map((recipient) => (
                  <span
                    key={recipient._id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono border border-foreground/15 bg-background text-foreground"
                  >
                    <span className="font-semibold">{recipient.fullName}</span>
                    <span className="text-muted-foreground">&lt;{recipient.email}&gt;</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Dispatch Result Summary */}
            {sendSummary && (
              <div className="p-4 rounded-2xl border border-foreground/15 bg-foreground/[0.03] space-y-3 text-sm">
                <div className="flex items-center gap-2 flex-wrap">
                  {sendSummary.sentCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                      <CheckCircle2 className="w-4 h-4" />
                      {sendSummary.sentCount} sent successfully
                    </span>
                  )}
                  {sendSummary.failedCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-semibold">
                      <AlertTriangle className="w-4 h-4" />
                      {sendSummary.failedCount} failed
                    </span>
                  )}
                </div>

                {sendSummary.failures.length > 0 && (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto border-t border-foreground/10 pt-2.5">
                    <p className="text-xs font-mono uppercase text-rose-600 dark:text-rose-400 font-semibold">
                      Failed Recipients:
                    </p>
                    <ul className="space-y-1 text-xs font-mono">
                      {sendSummary.failures.map((f) => (
                        <li
                          key={`${f.id}-${f.email}`}
                          className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300"
                        >
                          <span className="font-bold">{f.email || f.id}</span>: {f.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {sendError && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{sendError}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleReviewBeforeSend} className="space-y-4">
              <div>
                <label
                  htmlFor="ws-email-subject"
                  className="block text-xs font-mono uppercase text-muted-foreground mb-1.5"
                >
                  Subject *
                </label>
                <input
                  id="ws-email-subject"
                  type="text"
                  required
                  disabled={isSending || confirmingSend}
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    setSendError('');
                  }}
                  placeholder="e.g. QuantumXAI Winter School — Next Steps & Schedule"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/20 bg-background text-sm text-foreground placeholder:text-foreground/40 focus:outline-none focus:border-foreground/50 disabled:opacity-60"
                />
              </div>

              <div>
                <label
                  htmlFor="ws-email-body"
                  className="block text-xs font-mono uppercase text-muted-foreground mb-1.5"
                >
                  Message Body *
                </label>
                <textarea
                  id="ws-email-body"
                  rows={7}
                  required
                  disabled={isSending || confirmingSend}
                  value={body}
                  onChange={(e) => {
                    setBody(e.target.value);
                    setSendError('');
                  }}
                  placeholder={`Hi {{name}},\n\nThank you for applying to the QuantumXAI Winter School...\n\nWarmly,\nThe Quantum Nexus Global Team`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-foreground/20 bg-background text-sm text-foreground placeholder:text-foreground/40 focus:outline-none focus:border-foreground/50 resize-y disabled:opacity-60"
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Blank-line-separated paragraphs render cleanly in HTML and plain-text email clients.
                </p>
              </div>

              {/* Personalization sample preview */}
              {selectedApplicants[0] && (subject.trim() || body.trim()) && (
                <div className="p-3.5 rounded-xl border border-foreground/10 bg-foreground/[0.02] space-y-1.5 text-xs">
                  <p className="font-mono uppercase text-[10px] text-muted-foreground">
                    Sample Preview ({selectedApplicants[0].fullName})
                  </p>
                  {subject.trim() && (
                    <p className="font-semibold text-foreground">
                      Subject: {personalizePreview(subject.trim(), selectedApplicants[0].fullName)}
                    </p>
                  )}
                  {body.trim() && (
                    <p className="text-muted-foreground whitespace-pre-line line-clamp-4">
                      {personalizePreview(body.trim(), selectedApplicants[0].fullName)}
                    </p>
                  )}
                </div>
              )}

              {/* Explicit Confirmation Box or Action Buttons */}
              {confirmingSend ? (
                <div className="p-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                    <div className="text-xs space-y-1">
                      <p className="font-bold text-foreground">
                        Confirm sending to {selectedApplicants.length} applicant{selectedApplicants.length === 1 ? '' : 's'}?
                      </p>
                      <p className="text-muted-foreground">
                        Each recipient will receive an individual email with subject &ldquo;{subject.trim()}&rdquo;. Successful deliveries will be logged with a Sent timestamp.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2.5 flex-wrap">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isSending}
                      onClick={() => setConfirmingSend(false)}
                      className="rounded-xl text-xs"
                    >
                      Back to Edit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={isSending}
                      onClick={handleConfirmedSend}
                      className="rounded-xl text-xs gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white"
                    >
                      {isSending ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Sending ({selectedApplicants.length})...
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          Confirm &amp; Send Now
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSending}
                    onClick={() => handleComposerOpenChange(false)}
                    className="rounded-xl text-xs"
                  >
                    {sendSummary ? 'Close' : 'Cancel'}
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSending || selectedApplicants.length === 0 || !subject.trim() || !body.trim()}
                    className="rounded-xl text-xs gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Review &amp; Confirm Send ({selectedApplicants.length})
                  </Button>
                </div>
              )}
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
