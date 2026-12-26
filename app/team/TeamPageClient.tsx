"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clock3, Hammer, Linkedin, Twitter, Users, X } from "lucide-react";
import { Navigation } from "@/components/landing/navigation";
import { ShimmerLink } from "@/components/ui/shimmer-link";
import { BorderBeam } from "@/components/ui/border-beam";
import { getTeamMembers, TeamMember } from "@/lib/team-store";

// IDs of members that have been intentionally removed — block them from
// re-appearing via the backend even if they exist in MongoDB.
const REMOVED_IDS = new Set(["saurabh"]);

// Taken from the contributor application (/join-team).
const CONTRIBUTION_AREAS = [
  "Programs and events",
  "Content and education",
  "Research initiatives",
  "Technology and website",
  "Community and outreach",
  "Partnerships and industry relations",
  "Media and communication",
  "Design and creative",
  "Operations and strategy",
];

const PERKS = [
  { icon: Users, title: "Work on real QNG initiatives" },
  { icon: Hammer, title: "Build demonstrable work" },
  { icon: Clock3, title: "Choose a flexible schedule" },
];

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

function Avatar({ member, className, sizes }: { member: TeamMember; className?: string; sizes: string }) {
  if (!member.imageUrl) {
    return (
      <div className={`flex items-center justify-center bg-foreground/5 font-display text-5xl text-foreground/30 ${className}`}>
        {initials(member.name)}
      </div>
    );
  }
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <Image src={member.imageUrl} alt={member.name} fill sizes={sizes} className="object-cover object-top" />
    </div>
  );
}

function MemberCard({ member, index, onOpen }: { member: TeamMember; index: number; onOpen: (m: TeamMember) => void }) {
  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onOpen(member)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(member);
        }
      }}
      aria-label={`View profile of ${member.name}`}
      style={{ animationDelay: `${index * 80}ms` }}
      className="group relative cursor-pointer overflow-hidden rounded-3xl border border-foreground/10 bg-card animate-in fade-in slide-in-from-bottom-6 fill-mode-both duration-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-4"
    >
      <div className="relative aspect-[4/5]">
        <div className="absolute inset-0 grayscale transition-all duration-700 group-hover:scale-105 group-hover:grayscale-0">
          <Avatar member={member} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="h-full w-full" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

        {member.linkedin && (
          <a
            href={member.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            aria-label={`${member.name} on LinkedIn`}
            className="absolute right-4 top-4 flex h-10 w-10 translate-y-1 items-center justify-center rounded-full bg-white/90 text-black opacity-0 shadow-md backdrop-blur transition-all duration-300 hover:bg-white group-hover:translate-y-0 group-hover:opacity-100 focus-visible:opacity-100"
          >
            <Linkedin className="h-4 w-4 fill-current" />
          </a>
        )}

        <div className="absolute inset-x-0 bottom-0 p-6 text-white">
          {member.role && (
            <span className="mb-3 inline-block rounded-full border border-white/25 bg-white/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider backdrop-blur">
              {member.role.trim()}
            </span>
          )}
          <h3 className="font-display text-3xl leading-tight">{member.name}</h3>
          <div className="grid grid-rows-[0fr] transition-all duration-500 group-hover:grid-rows-[1fr]">
            <p className="overflow-hidden text-sm leading-relaxed text-white/75">
              <span className="block pt-3 line-clamp-3">{member.bio}</span>
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-white/60 transition-colors group-hover:text-white">
            View profile <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </article>
  );
}

export default function TeamPageClient() {
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [selected, setSelected] = useState<TeamMember | null>(null);

  useEffect(() => {
    const localMembers = getTeamMembers().filter((m) => !REMOVED_IDS.has(m.id));
    setTeamMembers(localMembers);

    // Merge backend (MongoDB) data with local defaults:
    // backend entries with a matching ID override, backend-only entries are appended.
    fetch("/api/team")
      .then((res) => res.json())
      .then((data) => {
        if (!(data.success && Array.isArray(data.data) && data.data.length > 0)) return;
        const remote: TeamMember[] = data.data
          .filter((m: any) => !REMOVED_IDS.has(m.id || (m._id ? String(m._id) : "")))
          .map((m: any) => ({
            id: m.id || (m._id ? String(m._id) : Date.now().toString()),
            name: m.name || "",
            role: m.role || "",
            bio: m.bio || "",
            imageUrl: m.imageUrl || "",
            linkedin: m.linkedin || "",
            twitter: m.twitter || "",
            order: typeof m.order === "number" ? m.order : 99,
            createdAt: m.createdAt || new Date().toISOString(),
          }));
        const merged = [...localMembers];
        remote.forEach((member) => {
          const i = merged.findIndex((e) => e.id === member.id);
          if (i >= 0) merged[i] = member;
          else merged.push(member);
        });
        setTeamMembers(merged.sort((a, b) => a.order - b.order));
      })
      .catch(() => {
        // MongoDB not configured / offline — keep local defaults
      });
  }, []);

  // Escape closes the profile; lock page scroll while it is open.
  useEffect(() => {
    if (!selected) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [selected]);

  return (
    <main className="relative min-h-screen overflow-x-clip noise-overlay">
      <Navigation />

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative border-b border-foreground/10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-30">
          {Array.from({ length: 11 }, (_, i) => (
            <div key={i} className="absolute inset-y-0 w-px bg-foreground/10" style={{ left: `${8.33 * (i + 1)}%` }} />
          ))}
        </div>
        <div className="relative mx-auto max-w-[1400px] px-6 pb-16 pt-32 lg:px-12 lg:pb-24 lg:pt-40">
          <span className="inline-flex items-center gap-3 font-mono text-sm text-muted-foreground animate-in fade-in duration-700">
            <span className="h-px w-8 bg-foreground/30" />
            The QNexus team
          </span>
          <div className="mt-8 flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
            <h1 className="font-display text-[clamp(3rem,8.5vw,8rem)] leading-[0.9] tracking-tight animate-in fade-in slide-in-from-bottom-4 duration-1000">
              The people behind
              <br />
              <span className="text-muted-foreground">the community.</span>
            </h1>
            <div className="max-w-md">
              <p className="text-lg leading-relaxed text-muted-foreground">
                Students and early quantum enthusiasts building a free,
                student-first community, open to students everywhere.
              </p>
              {teamMembers.length > 0 && (
                <div className="mt-6 flex items-center gap-4">
                  <div className="flex -space-x-3">
                    {teamMembers.slice(0, 5).map((m) => (
                      <Avatar
                        key={m.id}
                        member={m}
                        sizes="44px"
                        className="h-11 w-11 rounded-full border-2 border-background text-sm"
                      />
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">{teamMembers.length} people</span> building QNexus
                  </p>
                </div>
              )}
            </div>
          </div>
          <div className="mt-12 flex flex-col gap-4 sm:flex-row">
            <Link
              href="/join-team"
              className="group inline-flex h-14 items-center justify-center gap-2 rounded-full bg-foreground px-8 text-base font-medium text-background transition-colors hover:bg-foreground/90"
            >
              Join the team
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <a
              href="#members"
              className="inline-flex h-14 items-center justify-center rounded-full border border-foreground/20 px-8 text-base font-medium transition-colors hover:bg-foreground/5"
            >
              Meet the team
            </a>
          </div>
        </div>
      </section>

      {/* ── Members ──────────────────────────────────────────────────── */}
      <section id="members" className="scroll-mt-20 py-24 lg:py-32">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
          <div className="mb-12 flex items-end justify-between border-b border-foreground/10 pb-5">
            <div>
              <span className="inline-flex items-center gap-3 font-mono text-sm text-muted-foreground">
                <span className="h-px w-8 bg-foreground/30" />
                <span className="text-foreground">01</span> Core team
              </span>
              <h2 className="mt-4 font-display text-5xl leading-none lg:text-6xl">Meet the team</h2>
            </div>
            <span className="hidden font-mono text-sm text-muted-foreground sm:block">
              {teamMembers.length} member{teamMembers.length !== 1 ? "s" : ""}
            </span>
          </div>

          {teamMembers.length === 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="aspect-[4/5] animate-pulse rounded-3xl bg-foreground/5" />
              ))}
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {teamMembers.map((m, i) => (
                <MemberCard key={m.id} member={m} index={i} onOpen={setSelected} />
              ))}
            </div>
          )}
          <p className="mt-6 text-center font-mono text-xs text-muted-foreground">
            Hover a card to see more · click to open the full profile
          </p>
        </div>
      </section>

      {/* ── Join CTA ─────────────────────────────────────────────────── */}
      <section className="border-t border-foreground/10 py-24 lg:py-32">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
          <div className="relative overflow-hidden rounded-3xl border border-foreground/20 bg-background/60 shadow-2xl backdrop-blur-2xl">
            <BorderBeam size={220} duration={12} colorFrom="#141415" colorTo="#8B5CF6" />
            <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-foreground/10 blur-[120px]" />
            <div className="relative grid gap-12 px-8 py-16 lg:grid-cols-12 lg:px-16 lg:py-20">
              <div className="lg:col-span-6">
                <span className="inline-flex items-center rounded-full border border-foreground/20 bg-foreground/5 px-4 py-1.5 font-mono text-xs uppercase tracking-widest">
                  Contributor application
                </span>
                <h2 className="mt-8 font-display text-4xl leading-[0.95] tracking-tight sm:text-6xl">
                  Build something
                  <br />
                  <span className="text-muted-foreground">useful with us.</span>
                </h2>
                <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">
                  Help build the next generation of quantum talent, opportunity
                  and collaboration. Contributor roles are voluntary.
                </p>
                <ul className="mt-8 space-y-3">
                  {PERKS.map(({ icon: Icon, title }) => (
                    <li key={title} className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-foreground/15 bg-card">
                        <Icon className="h-4 w-4" />
                      </span>
                      {title}
                    </li>
                  ))}
                </ul>
                <ShimmerLink href="/join-team" className="mt-10 h-14 w-full gap-2 px-8 text-base font-medium sm:w-auto sm:inline-flex">
                  Apply to contribute
                  <ArrowUpRight className="h-4 w-4" />
                </ShimmerLink>
              </div>
              <div className="lg:col-span-6">
                <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Areas you can own</p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  {CONTRIBUTION_AREAS.map((area) => (
                    <Link
                      key={area}
                      href="/join-team"
                      className="rounded-full border border-foreground/12 bg-card px-4 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground hover:bg-foreground hover:text-background"
                    >
                      {area}
                    </Link>
                  ))}
                </div>
                <p className="mt-8 text-sm text-muted-foreground">
                  Have a question first?{" "}
                  <Link href="/contact" className="border-b border-foreground font-medium text-foreground">
                    Contact us
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Profile modal ────────────────────────────────────────────── */}
      {selected && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/50 p-4 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Profile of ${selected.name}`}
            onClick={(e) => e.stopPropagation()}
            className="relative grid max-h-[90vh] w-full max-w-3xl overflow-hidden overflow-y-auto rounded-3xl border border-foreground/10 bg-background shadow-2xl animate-in zoom-in-95 duration-200 sm:grid-cols-5"
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close profile"
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-foreground/10 bg-background/90 backdrop-blur transition-colors hover:bg-foreground/5"
            >
              <X className="h-4 w-4" />
            </button>
            <Avatar member={selected} sizes="(max-width: 640px) 100vw, 320px" className="aspect-[4/5] sm:col-span-2 sm:aspect-auto sm:min-h-[420px]" />
            <div className="flex flex-col p-8 sm:col-span-3">
              {selected.role && (
                <span className="self-start rounded-full bg-foreground px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-background">
                  {selected.role.trim()}
                </span>
              )}
              <h3 className="mt-4 font-display text-4xl leading-tight">{selected.name}</h3>
              <p className="mt-1 font-mono text-xs uppercase tracking-widest text-muted-foreground">QNexus core team</p>
              {selected.bio && <p className="mt-6 leading-relaxed text-muted-foreground">{selected.bio}</p>}
              <div className="mt-auto flex flex-wrap gap-2 pt-8">
                {selected.linkedin && (
                  <a
                    href={selected.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
                  >
                    <Linkedin className="h-4 w-4 fill-current" /> Connect on LinkedIn
                  </a>
                )}
                {selected.twitter && (
                  <a
                    href={selected.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${selected.name} on X`}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-foreground/15 transition-colors hover:bg-foreground/5"
                  >
                    <Twitter className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
