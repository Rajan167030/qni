'use client';

import { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SPEAKER_LIMITS, parseSpeakerForm, type SpeakerDetails } from '@/lib/speaker-form';

const EMPTY: SpeakerDetails = { name: '', email: '', topic: '', affiliation: '', link: '' };
const inputClass =
  'w-full px-4 py-3 rounded-xl border border-foreground/20 bg-background text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-foreground/60 transition-colors';

const FIELDS: { key: keyof SpeakerDetails; label: string; type?: string; autoComplete?: string; placeholder?: string; optional?: boolean }[] = [
  { key: 'name', label: 'Full name', autoComplete: 'name' },
  { key: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { key: 'topic', label: 'What would you like to speak about?', placeholder: 'e.g. Quantum error correction for beginners' },
  { key: 'affiliation', label: 'Role and organisation', placeholder: 'e.g. Research Scientist, IIT Madras', optional: true },
  { key: 'link', label: 'LinkedIn or website', placeholder: 'linkedin.com/in/yourname', optional: true },
];

export function SpeakerForm() {
  const [form, setForm] = useState(EMPTY);
  const [website, setWebsite] = useState('');
  const [error, setError] = useState('');
  const [state, setState] = useState<'editing' | 'sending' | 'sent'>('editing');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseSpeakerForm(form);
    if (!parsed.ok) return setError(parsed.error);
    setError('');
    setState('sending');
    try {
      const res = await fetch('/api/speakers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, website }),
      });
      const result = await res.json();
      if (result.success) return setState('sent');
      setError(result.message || 'Something went wrong. Please try again.');
    } catch {
      setError("We couldn't send your details. Please check your connection and try again.");
    }
    setState('editing');
  };

  return (
    <main className="min-h-screen bg-background text-foreground flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-lg">
        <p className="text-sm text-muted-foreground mb-3">Quantum Nexus Global</p>
        {state === 'sent' ? (
          <div role="status">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mb-4" aria-hidden="true" />
            <h1 className="font-display text-3xl font-bold mb-3">Thank you, {form.name.trim()}</h1>
            <p className="text-muted-foreground leading-relaxed">
              We have your details. Our team will contact you at <span className="text-foreground break-all">{form.email.trim()}</span>.
            </p>
          </div>
        ) : (
          <>
            <h1 className="font-display text-3xl sm:text-4xl font-bold mb-3">Speak at our events</h1>
            <p className="text-muted-foreground mb-8">Five short questions. We&apos;ll arrange the date and everything else with you.</p>
            <form onSubmit={submit} noValidate className="space-y-5">
              {FIELDS.map((f) => (
                <div key={f.key}>
                  <label htmlFor={f.key} className="block text-sm font-medium mb-1.5">
                    {f.label} {f.optional && <span className="font-normal text-muted-foreground">(optional)</span>}
                  </label>
                  <input
                    id={f.key}
                    type={f.type || 'text'}
                    autoComplete={f.autoComplete}
                    required={!f.optional}
                    maxLength={SPEAKER_LIMITS[f.key]}
                    placeholder={f.placeholder}
                    value={form[f.key]}
                    onChange={(e) => {
                      setForm({ ...form, [f.key]: e.target.value });
                      setError('');
                    }}
                    className={inputClass}
                  />
                </div>
              ))}
              <div className="hidden" aria-hidden="true">
                <input name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </div>
              {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
              <Button type="submit" disabled={state === 'sending'} className="w-full h-12 rounded-xl text-base gap-2">
                {state === 'sending' && <Loader2 className="w-4 h-4 animate-spin" />}
                {state === 'sending' ? 'Sending...' : 'Join as a speaker'}
              </Button>
              <p className="text-xs text-muted-foreground">We only use these details to contact you about speaking.</p>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
