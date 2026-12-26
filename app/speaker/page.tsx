import type { Metadata } from 'next';
import { SpeakerForm } from './SpeakerForm';

export const metadata: Metadata = {
  title: 'Become a Speaker — Quantum Nexus Global',
  description: 'Share a few details to speak at a Quantum Nexus Global event.',
  // Shared by invitation, so keep it out of search results
  robots: { index: false },
};

export default function SpeakerPage() {
  return <SpeakerForm />;
}
