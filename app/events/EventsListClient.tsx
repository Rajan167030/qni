'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarPlus,
  Check,
  Clock,
  MapPin,
  Search,
  Share2,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { Navigation } from '@/components/landing/navigation';
import { BorderBeam } from '@/components/ui/border-beam';
import {
  EventItem,
  resolveEventStatus,
  isRegistrationOpen,
  getRegistrationCloseHours,
  formatEventDate,
} from '@/lib/events-store';
import { getEventShareUrl } from '@/components/events/event-pass';
import { getSpeakerPhoto } from '@/lib/speaker-photos';

type FilterValue = 'all' | 'upcoming' | 'past';

const FILTERS: { label: string; value: FilterValue }[] = [
  { label: 'All', value: 'all' },
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'Past', value: 'past' },
];

function attendeeNumber(e: EventItem): number {
  return parseInt(e.attendees?.replace(/\D/g, '') || '0', 10) || 0;
}

/** Upcoming first (soonest first), then past (most recent first). */
function sortEvents(list: EventItem[]): EventItem[] {
  return [...list].sort((a, b) => {
    const as = resolveEventStatus(a);
    const bs = resolveEventStatus(b);
    if (as !== bs) return as === 'upcoming' ? -1 : 1;
    const at = a.eventDate ? new Date(a.eventDate).getTime() : 0;
    const bt = b.eventDate ? new Date(b.eventDate).getTime() : 0;
    return as === 'upcoming' ? at - bt : bt - at;
  });
}

// ─── Live countdown (client-only to avoid hydration mismatch) ──────────────
function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const target = new Date(to).getTime();
  const diff = now === null ? null : Math.max(0, target - now);
  const parts = [
    ['Days', diff === null ? null : Math.floor(diff / 86_400_000)],
    ['Hrs', diff === null ? null : Math.floor(diff / 3_600_000) % 24],
    ['Min', diff === null ? null : Math.floor(diff / 60_000) % 60],
    ['Sec', diff === null ? null : Math.floor(diff / 1000) % 60],
  ] as const;

  return (
    <div className="grid grid-cols-4 gap-2" aria-label="Time until the event starts">
      {parts.map(([label, value]) => (
        <div key={label} className="rounded-xl border border-foreground/10 bg-background px-2 py-3 text-center">
          <div className="font-display text-3xl tabular-nums leading-none sm:text-4xl">
            {value === null ? '--' : String(value).padStart(2, '0')}
          </div>
          <div className="mt-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
        </div>
      ))}
    </div>
  );
}

// ─── Poster image with a blurred backdrop so any aspect ratio looks good ───
function Poster({ event, className = '' }: { event: EventItem; className?: string }) {
  const isPast = resolveEventStatus(event) === 'past';
  if (!event.imageUrl) {
    return (
      <div className={`relative flex items-center justify-center overflow-hidden bg-foreground/[0.04] ${className}`}>
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-40 [background-image:linear-gradient(to_right,rgba(20,20,21,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(20,20,21,0.08)_1px,transparent_1px)] [background-size:28px_28px]"
        />
        <span className="relative font-display text-7xl text-foreground/15">{event.category?.charAt(0) || 'Q'}</span>
      </div>
    );
  }
  return (
    <div className={`relative overflow-hidden bg-foreground/5 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={event.imageUrl} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={event.imageUrl}
        alt={event.title}
        loading="lazy"
        className={`relative h-full w-full object-contain transition-transform duration-700 group-hover:scale-[1.03] ${isPast ? 'grayscale-[60%]' : ''}`}
      />
    </div>
  );
}

function StatusPill({ event }: { event: EventItem }) {
  const isPast = resolveEventStatus(event) === 'past';
  const open = isRegistrationOpen(event);
  const label = isPast ? 'Past' : open ? 'Registration open' : 'Registration closed';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider backdrop-blur ${
        isPast ? 'bg-background/85 text-muted-foreground' : open ? 'bg-foreground text-background' : 'bg-background/85 text-foreground'
      }`}
    >
      {!isPast && <span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-emerald-400' : 'bg-amber-500'}`} />}
      {label}
    </span>
  );
}

// ─── Grid card ─────────────────────────────────────────────────────────────
function EventCard({ event, index, onOpen }: { event: EventItem; index: number; onOpen: (e: EventItem) => void }) {
  const isPast = resolveEventStatus(event) === 'past';
  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`${event.title}, ${formatEventDate(event)}. Open details.`}
      onClick={() => onOpen(event)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(event);
        }
      }}
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-3xl border border-foreground/10 bg-card transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 fill-mode-both hover:-translate-y-1 hover:border-foreground/25 hover:shadow-[0_30px_60px_-35px_rgba(20,20,21,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-4"
    >
      <div className="relative">
        <Poster event={event} className="aspect-[4/3]" />
        <div className="absolute left-4 top-4 flex flex-col items-center rounded-2xl border border-foreground/10 bg-background/90 px-3 py-2 text-center backdrop-blur">
          <span className="font-display text-2xl leading-none">{event.day}</span>
          <span className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{event.month}</span>
        </div>
        <div className="absolute right-4 top-4">
          <StatusPill event={event} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          {event.category && <span className="rounded-full border border-foreground/12 px-2.5 py-0.5 text-foreground">{event.category}</span>}
          {event.badge && <span>{event.badge}</span>}
        </div>
        <h3 className="mt-4 font-display text-2xl leading-tight">{event.title}</h3>
        {event.description && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{event.description}</p>}

        <div className="mt-5 space-y-1.5 text-sm text-muted-foreground">
          {event.time && (
            <p className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 shrink-0" /> {event.time}
            </p>
          )}
          {event.location && (
            <p className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{event.location}</span>
            </p>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-foreground/10 pt-5 mt-6">
          <span className="flex items-center gap-2 text-sm">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{event.attendees || '0'}</span>
            <span className="text-muted-foreground">{isPast ? 'attended' : 'attending'}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-sm font-medium">
            {isPast ? 'Recap' : 'Details'}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </article>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────
export default function EventsListClient({ initialEvents }: { initialEvents: EventItem[] }) {
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [filter, setFilter] = useState<FilterValue>('all');
  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [shareCopied, setShareCopied] = useState(false);

  const sorted = useMemo(() => sortEvents(initialEvents), [initialEvents]);
  const upcoming = useMemo(() => sorted.filter((e) => resolveEventStatus(e) === 'upcoming'), [sorted]);
  const past = useMemo(() => sorted.filter((e) => resolveEventStatus(e) === 'past'), [sorted]);
  const totalAttendees = useMemo(() => sorted.reduce((sum, e) => sum + attendeeNumber(e), 0), [sorted]);
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(sorted.map((e) => e.category).filter(Boolean)))],
    [sorted],
  );

  // The soonest upcoming event with registration open gets the spotlight.
  const featured = useMemo(() => upcoming.find((e) => isRegistrationOpen(e)) ?? upcoming[0] ?? null, [upcoming]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sorted.filter((e) => {
      if (filter !== 'all' && resolveEventStatus(e) !== filter) return false;
      if (category !== 'All' && e.category !== category) return false;
      if (!q) return true;
      return [e.title, e.description, e.location, e.category, ...(e.speakers || [])]
        .filter(Boolean)
        .some((s) => s.toLowerCase().includes(q));
    });
  }, [sorted, filter, category, query]);

  const filteredUpcoming = filtered.filter((e) => resolveEventStatus(e) === 'upcoming');
  const filteredPast = filtered.filter((e) => resolveEventStatus(e) === 'past');

  // Panel open/close + body scroll lock + Escape to close
  useEffect(() => {
    if (!selectedEvent) {
      setPanelOpen(false);
      document.body.style.overflow = '';
      return;
    }
    const t = setTimeout(() => setPanelOpen(true), 10);
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePanel();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEvent]);

  const closePanel = () => {
    setPanelOpen(false);
    setTimeout(() => setSelectedEvent(null), 350);
  };

  const handleShare = async (event: EventItem) => {
    const url = getEventShareUrl(event.id);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: event.title, text: event.description, url });
        return;
      } catch {
        // cancelled — fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  const resetFilters = () => {
    setFilter('all');
    setCategory('All');
    setQuery('');
  };

  const counts: Record<FilterValue, number> = { all: sorted.length, upcoming: upcoming.length, past: past.length };

  return (
    <main className="relative min-h-screen overflow-x-clip noise-overlay">
      <Navigation />

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <section className="relative border-b border-foreground/10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-30">
          {Array.from({ length: 11 }, (_, i) => (
            <div key={i} className="absolute inset-y-0 w-px bg-foreground/10" style={{ left: `${8.33 * (i + 1)}%` }} />
          ))}
        </div>
        <div className="relative mx-auto max-w-[1400px] px-6 pb-14 pt-32 lg:px-12 lg:pb-20 lg:pt-40">
          <span className="inline-flex items-center gap-3 font-mono text-sm text-muted-foreground animate-in fade-in slide-in-from-bottom-2 duration-700">
            <span className="h-px w-8 bg-foreground/30" />
            Free talks · Workshops · Hackathons
          </span>
          <div className="mt-8 flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
            <h1 className="font-display text-[clamp(3.25rem,9vw,8.5rem)] leading-[0.9] tracking-tight animate-in fade-in slide-in-from-bottom-4 duration-1000">
              Events
              <br />
              <span className="text-muted-foreground">learn together.</span>
            </h1>
            <p className="max-w-md text-lg leading-relaxed text-muted-foreground">
              Join researchers, industry leaders and fellow students at QNexus
              events. Register in a minute and get your event pass by email.
            </p>
          </div>

          <dl className="mt-14 grid grid-cols-3 divide-x divide-foreground/10 border-y border-foreground/10">
            {[
              ['Upcoming', upcoming.length],
              ['Past events', past.length],
              ['Registrations', totalAttendees.toLocaleString('en-IN')],
            ].map(([label, value]) => (
              <div key={label} className="py-5 pl-4 first:pl-0 sm:pl-8">
                <dd className="font-display text-3xl sm:text-5xl">{value}</dd>
                <dt className="mt-1 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Featured next event ─────────────────────────────────────────── */}
      {featured && (
        <section className="border-b border-foreground/10 py-16 lg:py-20">
          <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
            <p className="mb-6 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted-foreground">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Next up
            </p>
            <div className="group relative grid overflow-hidden rounded-3xl border border-foreground/15 bg-card shadow-[0_40px_80px_-50px_rgba(20,20,21,0.45)] lg:grid-cols-12">
              <BorderBeam size={180} duration={10} colorFrom="#141415" colorTo="#8B5CF6" borderWidth={1.5} />
              <button
                type="button"
                onClick={() => setSelectedEvent(featured)}
                className="relative lg:col-span-5"
                aria-label={`Open details for ${featured.title}`}
              >
                <Poster event={featured} className="aspect-[4/3] h-full w-full lg:aspect-auto lg:min-h-[420px]" />
              </button>
              <div className="flex flex-col p-8 lg:col-span-7 lg:p-12">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  {featured.category && <span className="rounded-full border border-foreground/12 px-2.5 py-0.5 text-foreground">{featured.category}</span>}
                  {featured.badge && <span>{featured.badge}</span>}
                  {featured.price && <span>· {featured.price}</span>}
                </div>
                <h2 className="mt-5 font-display text-4xl leading-[1.05] tracking-tight lg:text-5xl">{featured.title}</h2>
                {featured.description && <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted-foreground">{featured.description}</p>}

                <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                  <span className="flex items-center gap-2"><CalendarPlus className="h-4 w-4" />{formatEventDate(featured)}</span>
                  {featured.time && <span className="flex items-center gap-2"><Clock className="h-4 w-4" />{featured.time}</span>}
                  {featured.location && <span className="flex items-center gap-2"><MapPin className="h-4 w-4" />{featured.location}</span>}
                </div>

                {featured.eventDate && (
                  <div className="mt-8 max-w-md">
                    <Countdown to={featured.eventDate} />
                  </div>
                )}

                <div className="mt-auto flex flex-col gap-3 pt-8 sm:flex-row sm:items-center">
                  {isRegistrationOpen(featured) ? (
                    <Link
                      href={`/events/${featured.id}/register`}
                      className="group/btn inline-flex h-13 items-center justify-center gap-2 rounded-full bg-foreground px-8 py-4 text-base font-medium text-background transition-colors hover:bg-foreground/90"
                    >
                      Register now
                      <ArrowRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-1" />
                    </Link>
                  ) : (
                    <span className="inline-flex items-center justify-center rounded-full border border-foreground/15 px-8 py-4 text-sm text-muted-foreground">
                      Registration closed
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(featured)}
                    className="inline-flex items-center justify-center rounded-full border border-foreground/20 px-8 py-4 text-base font-medium transition-colors hover:bg-foreground/5"
                  >
                    View details
                  </button>
                  {attendeeNumber(featured) > 0 && (
                    <span className="flex items-center gap-2 text-sm text-muted-foreground sm:ml-2">
                      <Users className="h-4 w-4" /> {featured.attendees} registered
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── No upcoming event: say so, and point to the archive ─────────── */}
      {!featured && past.length > 0 && (
        <section className="border-b border-foreground/10 py-12">
          <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 sm:flex-row sm:items-center sm:justify-between lg:px-12">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">No upcoming events right now</p>
              <h2 className="mt-2 font-display text-3xl lg:text-4xl">The next session is being planned.</h2>
              <p className="mt-2 text-muted-foreground">
                Meanwhile, explore our {past.length} past event{past.length !== 1 ? 's' : ''} below.
              </p>
            </div>
            <div className="flex shrink-0 gap-3">
              <a
                href="#all-events"
                className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
              >
                See past events <ArrowRight className="h-4 w-4 rotate-90" />
              </a>
              <Link
                href="/join"
                className="inline-flex items-center rounded-full border border-foreground/20 px-6 py-3 text-sm font-medium transition-colors hover:bg-foreground/5"
              >
                Get notified
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ── Toolbar ────────────────────────────────────────────────────── */}
      <section id="all-events" className="scroll-mt-20 py-16 lg:py-20">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
          <div className="sticky top-20 z-30 -mx-2 mb-12 rounded-2xl border border-foreground/10 bg-background/85 p-2 backdrop-blur-xl">
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
              <div role="group" aria-label="Filter by status" className="flex rounded-xl bg-foreground/[0.04] p-1">
                {FILTERS.map(({ label, value }) => {
                  const active = filter === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setFilter(value)}
                      aria-pressed={active}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all lg:flex-none ${
                        active ? 'bg-foreground text-background shadow-sm' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {label}
                      <span className={`font-mono text-[11px] ${active ? 'text-background/60' : 'text-muted-foreground/70'}`}>{counts[value]}</span>
                    </button>
                  );
                })}
              </div>

              {categories.length > 2 && (
                <div className="flex gap-1.5 overflow-x-auto px-1 [scrollbar-width:none] lg:flex-1">
                  {categories.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCategory(c)}
                      aria-pressed={category === c}
                      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                        category === c ? 'border-foreground bg-foreground/5 text-foreground' : 'border-foreground/10 text-muted-foreground hover:border-foreground/30'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}

              <label className="relative flex items-center lg:ml-auto lg:w-72">
                <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search events, speakers…"
                  aria-label="Search events"
                  className="h-10 w-full rounded-xl border border-foreground/10 bg-background pl-10 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground/40"
                />
              </label>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="flex flex-col items-center rounded-3xl border border-dashed border-foreground/20 px-6 py-24 text-center">
              <Search className="h-8 w-8 text-muted-foreground" />
              <h3 className="mt-5 font-display text-3xl">{sorted.length === 0 ? 'New events coming soon' : 'No events match'}</h3>
              <p className="mt-2 max-w-sm text-muted-foreground">
                {sorted.length === 0
                  ? 'We’re planning the next sessions. Join the community to hear first.'
                  : 'Try a different search or clear the filters.'}
              </p>
              {sorted.length === 0 ? (
                <Link href="/join" className="mt-6 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background">
                  Join the community
                </Link>
              ) : (
                <button type="button" onClick={resetFilters} className="mt-6 rounded-full border border-foreground/20 px-6 py-3 text-sm font-medium hover:bg-foreground/5">
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-20">
              {[
                { key: 'upcoming', title: 'Upcoming', items: filteredUpcoming },
                { key: 'past', title: 'Past events', items: filteredPast },
              ]
                .filter((g) => g.items.length > 0)
                .map((group) => (
                  <div key={group.key}>
                    <div className="mb-8 flex items-end justify-between border-b border-foreground/10 pb-4">
                      <h2 className="font-display text-4xl lg:text-5xl">{group.title}</h2>
                      <span className="font-mono text-sm text-muted-foreground">
                        {group.items.length} event{group.items.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {group.items.map((event, idx) => (
                        <EventCard key={event.id} event={event} index={idx} onOpen={setSelectedEvent} />
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </section>

      {/* ── Slide-in detail panel ───────────────────────────────────────── */}
      {selectedEvent && (
        <>
          <div
            className={`fixed inset-0 z-[60] bg-foreground/40 backdrop-blur-sm transition-opacity duration-300 ${panelOpen ? 'opacity-100' : 'opacity-0'}`}
            onClick={closePanel}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Event details: ${selectedEvent.title}`}
            className={`fixed bottom-0 right-0 top-0 z-[70] w-full max-w-[560px] overflow-y-auto border-l border-foreground/10 bg-background shadow-2xl transition-transform duration-300 ease-out ${
              panelOpen ? 'translate-x-0' : 'translate-x-full'
            }`}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-foreground/10 bg-background/90 px-6 py-4 backdrop-blur">
              <StatusPill event={selectedEvent} />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleShare(selectedEvent)}
                  aria-label="Share this event"
                  title={shareCopied ? 'Link copied!' : 'Share this event'}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-foreground/15 transition-colors hover:bg-foreground/5"
                >
                  {shareCopied ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={closePanel}
                  aria-label="Close event details"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-foreground/15 transition-colors hover:bg-foreground/5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {selectedEvent.imageUrl && <Poster event={selectedEvent} className="aspect-[4/3] w-full" />}

            <div className="space-y-8 p-6 sm:p-8">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                  {formatEventDate(selectedEvent)}
                  {selectedEvent.dayLabel ? ` · ${selectedEvent.dayLabel}` : ''}
                </p>
                <h2 className="mt-3 font-display text-4xl leading-tight">{selectedEvent.title}</h2>
                <p className="mt-4 whitespace-pre-line leading-relaxed text-muted-foreground">
                  {selectedEvent.fullDescription || selectedEvent.description}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/10">
                {[
                  { icon: MapPin, label: 'Location', value: selectedEvent.location },
                  { icon: Clock, label: 'Time', value: selectedEvent.time },
                  { icon: Users, label: 'Attendees', value: `${selectedEvent.attendees || '0'} ${resolveEventStatus(selectedEvent) === 'past' ? 'attended' : 'attending'}` },
                  { icon: Ticket, label: 'Tickets', value: selectedEvent.price },
                ]
                  .filter((f) => f.value)
                  .map(({ icon: Icon, label, value }) => (
                    <div key={label} className="bg-card p-4">
                      <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                        <Icon className="h-3 w-3" /> {label}
                      </dt>
                      <dd className="mt-1.5 text-sm font-medium leading-snug">{value}</dd>
                    </div>
                  ))}
              </dl>

              {selectedEvent.schedule && selectedEvent.schedule.length > 0 && (
                <div>
                  <h3 className="font-display text-2xl">Agenda</h3>
                  <ol className="mt-4 border-l border-foreground/15">
                    {selectedEvent.schedule.map((item, idx) => (
                      <li key={idx} className="relative pb-5 pl-6 last:pb-0">
                        <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-foreground" />
                        <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{item.time}</p>
                        <p className="mt-0.5 font-medium">{item.title}</p>
                        {item.speaker && <p className="text-sm text-muted-foreground">{item.speaker}</p>}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {selectedEvent.speakers && selectedEvent.speakers.filter(Boolean).length > 0 && (
                <div>
                  <h3 className="font-display text-2xl">Speakers</h3>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {selectedEvent.speakers.filter(Boolean).map((s, idx) => {
                      const photo = getSpeakerPhoto(s);
                      return (
                        <div key={idx} className="flex items-center gap-3 rounded-xl border border-foreground/10 bg-card p-3">
                          {photo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={photo} alt={s} className="h-10 w-10 shrink-0 rounded-full object-cover object-top" />
                          ) : (
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-foreground font-display text-lg text-background">
                              {s.charAt(0)}
                            </span>
                          )}
                          <span className="text-sm font-medium">{s}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Sticky action bar */}
            <div className="sticky bottom-0 space-y-2 border-t border-foreground/10 bg-background/95 p-4 backdrop-blur sm:px-8">
              {isRegistrationOpen(selectedEvent) ? (
                <Link
                  href={`/events/${selectedEvent.id}/register`}
                  className="group flex w-full items-center justify-center gap-2 rounded-full bg-foreground px-6 py-4 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
                >
                  Register for this event
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              ) : (
                <p className="flex w-full items-center justify-center rounded-full bg-foreground/5 px-6 py-4 text-sm text-muted-foreground">
                  {resolveEventStatus(selectedEvent) === 'past'
                    ? 'This event has ended'
                    : `Registration closed (${getRegistrationCloseHours(selectedEvent)}h before start)`}
                </p>
              )}
              <div className="flex gap-2">
                {selectedEvent.calendarLink && resolveEventStatus(selectedEvent) === 'upcoming' && (
                  <a
                    href={selectedEvent.calendarLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-1 items-center justify-center gap-2 rounded-full border border-foreground/15 px-4 py-3 text-sm font-medium transition-colors hover:bg-foreground/5"
                  >
                    <CalendarPlus className="h-4 w-4" /> Add to calendar
                  </a>
                )}
                <Link
                  href={`/events/${selectedEvent.id}`}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full border border-foreground/15 px-4 py-3 text-sm font-medium transition-colors hover:bg-foreground/5"
                >
                  Full event page <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
