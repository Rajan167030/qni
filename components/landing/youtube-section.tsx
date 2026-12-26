"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Bell, Play } from "lucide-react";
import { ShimmerLink } from "@/components/ui/shimmer-link";
import { BorderBeam } from "@/components/ui/border-beam";
import { Marquee } from "@/components/ui/marquee";
import { YOUTUBE_CHANNEL_HANDLE, YOUTUBE_CHANNEL_URL, type YouTubeVideo } from "@/lib/youtube";

const YT_RED = "#FF0033";

function YouTubeLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 20" aria-hidden="true" className={className}>
      <path fill={YT_RED} d="M27.4 3.1A3.5 3.5 0 0 0 24.9.6C22.7 0 14 0 14 0S5.3 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.3 20 14 20 14 20s8.7 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5C28 14.7 28 10 28 10s0-4.7-.6-6.9Z" />
      <path fill="#fff" d="m11.2 14.3 7.2-4.3-7.2-4.3v8.6Z" />
    </svg>
  );
}

/** Thumbnail that falls back from the HD image to the always-available one. */
function Thumb({ id, alt, className = "" }: { id: string; alt: string; className?: string }) {
  const [src, setSrc] = useState(`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`);
  useEffect(() => setSrc(`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`), [id]);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onLoad={(e) => {
        // YouTube serves a 120px grey placeholder when no HD thumbnail exists.
        if (e.currentTarget.naturalWidth <= 120) setSrc(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`);
      }}
      onError={() => setSrc(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`)}
      className={className}
    />
  );
}

function formatDate(iso?: string) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function formatViews(n?: number) {
  if (n === undefined) return null;
  return `${Intl.NumberFormat("en", { notation: "compact" }).format(n)} views`;
}

export function YouTubeSection({ videos }: { videos: YouTubeVideo[] }) {
  const [activeId, setActiveId] = useState(videos[0]?.id);
  const [playing, setPlaying] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setIsVisible(true), { threshold: 0.1 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (videos.length === 0) return null;
  const active = videos.find((v) => v.id === activeId) ?? videos[0];

  const choose = (id: string) => {
    setActiveId(id);
    setPlaying(true);
    playerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const meta = [formatDate(active.published), formatViews(active.views)].filter(Boolean).join(" · ");

  return (
    <section ref={sectionRef} id="videos" className="relative border-t border-foreground/10 bg-background py-24 text-foreground lg:py-32">
      <div className="mx-auto max-w-[1400px] px-6 lg:px-12">
        {/* Header */}
        <div className="mb-14 flex flex-col justify-between gap-8 lg:mb-16 lg:flex-row lg:items-end">
          <div>
            <span className="mb-6 inline-flex items-center gap-3 font-mono text-sm text-muted-foreground">
              <span className="h-px w-8 bg-foreground/30" />
              On YouTube
            </span>
            <h2
              className={`font-display text-3xl tracking-tight transition-all duration-700 sm:text-4xl lg:text-6xl ${
                isVisible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
              }`}
            >
              Watch our sessions.
              <br />
              <span className="text-muted-foreground">Learn at your own pace.</span>
            </h2>
          </div>
          <a
            href={YOUTUBE_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 self-start border-b border-foreground pb-1 text-sm font-medium lg:self-auto"
          >
            View all on YouTube
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </div>

        <div
          className={`grid gap-6 transition-all duration-1000 lg:grid-cols-12 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"
          }`}
        >
          {/* Player */}
          <div ref={playerRef} className="lg:col-span-8">
            <div className="relative overflow-hidden rounded-3xl border border-foreground/15 bg-foreground shadow-[0_40px_80px_-45px_rgba(20,20,21,0.6)]">
              <div className="relative aspect-video">
                {playing ? (
                  <iframe
                    key={active.id}
                    src={`https://www.youtube-nocookie.com/embed/${active.id}?autoplay=1&rel=0&modestbranding=1`}
                    title={active.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    className="absolute inset-0 h-full w-full"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setPlaying(true)}
                    aria-label={`Play video: ${active.title}`}
                    className="group absolute inset-0 h-full w-full"
                  >
                    <Thumb id={active.id} alt={active.title} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/20" />
                    {/* Play button with ripple rings */}
                    <span className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center">
                      <span className="absolute h-24 w-24 animate-ping rounded-full bg-white/20 motion-reduce:hidden" />
                      <span className="absolute h-28 w-28 rounded-full border border-white/30 transition-transform duration-500 group-hover:scale-110" />
                      <span
                        className="relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-2xl transition-transform duration-300 group-hover:scale-110"
                        style={{ backgroundColor: YT_RED }}
                      >
                        <Play className="ml-1 h-8 w-8 fill-current" />
                      </span>
                    </span>
                  </button>
                )}
              </div>
              {!playing && (
                <div className="border-t border-white/10 bg-black/80 p-4 text-left text-white">
                  {meta && <p className="font-mono text-xs uppercase tracking-widest text-white/70">{meta}</p>}
                  <p className="mt-2 font-display text-base leading-snug">{active.title}</p>
                </div>
              )}
            </div>
          </div>

          {/* Channel card */}
          <aside className="relative flex flex-col overflow-hidden rounded-3xl border border-foreground/15 bg-card p-8 lg:col-span-4">
            <BorderBeam size={160} duration={9} colorFrom={YT_RED} colorTo="#8B5CF6" />
            <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full blur-3xl" style={{ backgroundColor: `${YT_RED}1f` }} />

            <div className="relative flex items-center gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-foreground/10 bg-background">
                <YouTubeLogo className="h-6 w-8" />
              </span>
              <div>
                <p className="font-display text-2xl leading-tight">Quantum Nexus Global</p>
                <p className="font-mono text-xs text-muted-foreground">{YOUTUBE_CHANNEL_HANDLE}</p>
              </div>
            </div>

            <p className="relative mt-6 leading-relaxed text-muted-foreground">
              Recordings of our talks, Winter School sessions and community
              events. Missed a live session? Catch up here.
            </p>

            <div className="relative mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/10">
              <div className="bg-card p-4">
                <p className="font-display text-3xl">{videos.length}</p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  Video{videos.length !== 1 ? "s" : ""} here
                </p>
              </div>
              <div className="bg-card p-4">
                <p className="font-display text-3xl">Free</p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Always</p>
              </div>
            </div>

            <div className="relative mt-auto space-y-2 pt-8">
              <ShimmerLink
                href={`${YOUTUBE_CHANNEL_URL}?sub_confirmation=1`}
                target="_blank"
                rel="noopener noreferrer"
                background={YT_RED}
                borderRadius="16px"
                className="h-14 w-full gap-2 text-base font-semibold"
              >
                <Bell className="h-4 w-4" />
                Subscribe on YouTube
              </ShimmerLink>
              <p className="text-center font-mono text-[11px] text-muted-foreground">Get notified when new sessions go live</p>
            </div>
          </aside>
        </div>

        {videos.length > 1 && (
          <div className="mt-14 flex items-end justify-between">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              All videos · {videos.length}
            </p>
            <p className="hidden font-mono text-xs text-muted-foreground sm:block">Hover to pause · click to play</p>
          </div>
        )}
      </div>

      {/* Moving slider of every video (Magic UI Marquee), full-bleed */}
      {videos.length > 1 && (
        <div className="relative mt-5">
          <Marquee pauseOnHover repeat={3} className="[--duration:45s] [--gap:1.25rem] py-4">
            {videos.map((v, i) => {
              const isActive = v.id === active.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => choose(v.id)}
                  aria-label={`Play: ${v.title}`}
                  className={`group/card relative w-[280px] shrink-0 overflow-hidden rounded-2xl border bg-card text-left transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_24px_50px_-28px_rgba(20,20,21,0.5)] sm:w-[340px] ${
                    isActive ? "border-foreground ring-2 ring-foreground/80 ring-offset-2 ring-offset-background" : "border-foreground/10"
                  }`}
                >
                  <div className="relative aspect-video overflow-hidden bg-foreground/5">
                    <Thumb id={v.id} alt={v.title} className="h-full w-full object-cover transition-transform duration-500 group-hover/card:scale-105" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-white backdrop-blur">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {isActive ? (
                      <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-white" style={{ backgroundColor: YT_RED }}>
                        <span className="flex h-2.5 items-end gap-[2px]" aria-hidden="true">
                          <span className="w-[2px] animate-pulse bg-white" style={{ height: "60%" }} />
                          <span className="w-[2px] animate-pulse bg-white [animation-delay:150ms]" style={{ height: "100%" }} />
                          <span className="w-[2px] animate-pulse bg-white [animation-delay:300ms]" style={{ height: "40%" }} />
                        </span>
                        {playing ? "Now playing" : "Selected"}
                      </span>
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="flex h-12 w-12 scale-75 items-center justify-center rounded-full text-white opacity-0 shadow-lg transition-all duration-300 group-hover/card:scale-100 group-hover/card:opacity-100" style={{ backgroundColor: YT_RED }}>
                          <Play className="ml-0.5 h-5 w-5 fill-current" />
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="p-4">
                    <p className="line-clamp-2 min-h-[2.75rem] text-sm font-medium leading-snug">{v.title}</p>
                    {(v.published || v.views !== undefined) && (
                      <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">
                        {[formatDate(v.published), formatViews(v.views)].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </Marquee>
          {/* soft edge fade */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-background to-transparent sm:w-40" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-background to-transparent sm:w-40" />
        </div>
      )}
    </section>
  );
}
