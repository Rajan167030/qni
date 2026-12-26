// Speaker sign-up form: shared by the public form, its API and the admin page.

export const SPEAKER_STATUSES = ['New', 'Accepted', 'Declined'] as const;
export type SpeakerStatus = (typeof SPEAKER_STATUSES)[number];

export interface SpeakerDetails {
  name: string;
  email: string;
  topic: string;
  /** e.g. "Research Scientist, IIT Madras" */
  affiliation: string;
  /** LinkedIn or website */
  link: string;
}

export interface SpeakerSubmission extends SpeakerDetails {
  id: string;
  status: SpeakerStatus;
  createdAt: string;
}

export const SPEAKER_LIMITS: Record<keyof SpeakerDetails, number> = {
  name: 100,
  email: 200,
  topic: 300,
  affiliation: 200,
  link: 300,
};

export function parseSpeakerForm(raw: unknown): { ok: true; data: SpeakerDetails } | { ok: false; error: string } {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const read = (key: keyof SpeakerDetails) => (typeof input[key] === 'string' ? (input[key] as string).trim() : '');
  const data: SpeakerDetails = {
    name: read('name'),
    email: read('email').toLowerCase(),
    topic: read('topic'),
    affiliation: read('affiliation'),
    link: read('link'),
  };

  if (!data.name) return { ok: false, error: 'Please enter your name.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return { ok: false, error: 'Please enter a valid email address.' };
  if (!data.topic) return { ok: false, error: 'Please tell us what you would like to speak about.' };
  if (data.link) {
    // People often type "linkedin.com/in/name" without https://
    if (!/^[a-z][a-z0-9+.-]*:/i.test(data.link)) data.link = `https://${data.link}`;
    let valid = false;
    try {
      const url = new URL(data.link);
      valid = ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.');
    } catch {}
    if (!valid) return { ok: false, error: 'Please check the LinkedIn or website link, or leave it empty.' };
  }
  for (const key of Object.keys(SPEAKER_LIMITS) as (keyof SpeakerDetails)[]) {
    if (data[key].length > SPEAKER_LIMITS[key]) {
      return { ok: false, error: `Please keep each answer short (${key} can be up to ${SPEAKER_LIMITS[key]} characters).` };
    }
  }
  return { ok: true, data };
}
