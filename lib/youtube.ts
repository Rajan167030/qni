// YouTube channel videos for the landing page.
// Uses the channel's public RSS feed — no API key needed. New uploads show up
// automatically (the feed is re-fetched at most once an hour).

export const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@QuantumNexusGlobal";
export const YOUTUBE_CHANNEL_HANDLE = "@QuantumNexusGlobal";
const YOUTUBE_CHANNEL_ID = "UCZ52TVENgsalnefyI_b4XQw";
const FEED_URLS = [
  `https://www.youtube.com/feeds/videos.xml?channel_id=${YOUTUBE_CHANNEL_ID}`,
  // "QNG Winterschool" playlist
  "https://www.youtube.com/feeds/videos.xml?playlist_id=PLA5mnzkk_mc8",
];

export interface YouTubeVideo {
  id: string;
  title: string;
  published?: string; // ISO date
  views?: number;
}

/**
 * Videos that should always appear, even if the RSS feed leaves them out
 * (YouTube's feed often skips live-stream recordings). Add an entry here to
 * pin a video: the id is the part after `watch?v=` in its URL.
 */
export const PINNED_VIDEOS: YouTubeVideo[] = [
  // QNG Winterschool playlist, newest first
  { id: "BRRVqV1_--8", title: "Hybrid Quantum-Classical Diffusion Models | Gopal Joshi | Quantum × AI Winter School – Day 5" },
  { id: "nTHlt55ipr8", title: "Quantum Machine Learning I: Foundations, Methods & Challenges | Dr. Ayana Sarkar | Day 4" },
  { id: "j9JBriupGEs", title: "How GPUs and Quantum Processors Work Together in QML | Smriti Bajaj | Day 3" },
  { id: "vLlOee2Zpi4", title: "Quantum Feature Maps & Data Encoding | Malaika Qitluq | Quantum × AI Winter School – Day 2" },
  { id: "pOvFCD7LJf0", title: "QuantumXAI Winter School 2026–27 | Day 1: Inaugural Session" },
];

const MAX_VIDEOS = 24;

function decodeXml(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseFeed(xml: string): YouTubeVideo[] {
  const entries = xml.split("<entry>").slice(1);
  return entries
    .map((entry) => {
      const id = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1];
      const title = entry.match(/<title>([^<]*)<\/title>/)?.[1];
      const published = entry.match(/<published>([^<]+)<\/published>/)?.[1];
      const views = entry.match(/<media:statistics views="(\d+)"/)?.[1];
      if (!id || !title) return null;
      return { id, title: decodeXml(title), published, views: views ? Number(views) : undefined };
    })
    .filter((v): v is NonNullable<typeof v> => v !== null);
}

/** Latest channel videos (newest first) plus pinned videos. Never throws. */
export async function fetchYouTubeVideos(): Promise<YouTubeVideo[]> {
  const results = await Promise.all(
    FEED_URLS.map(async (url) => {
      try {
        const res = await fetch(url, { next: { revalidate: 3600 } });
        return res.ok ? parseFeed(await res.text()) : [];
      } catch {
        return []; // Network issue — fall back to pinned videos.
      }
    }),
  );

  // Newest feed uploads first, de-duplicated.
  const feed: YouTubeVideo[] = [];
  for (const v of results.flat().sort((a, b) => (b.published || "").localeCompare(a.published || ""))) {
    if (!feed.some((f) => f.id === v.id)) feed.push(v);
  }

  const seen = new Set(feed.map((v) => v.id));
  const pinnedMissing = PINNED_VIDEOS.filter((v) => !seen.has(v.id));
  return [...feed, ...pinnedMissing].slice(0, MAX_VIDEOS);
}
