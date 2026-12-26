"use client";

import type { COBEOptions } from "cobe";
import { Globe } from "@/components/ui/globe";

// Module-level constant: the Globe re-creates itself whenever `config` changes,
// so it must keep a stable reference.
const CONFIG: COBEOptions = {
  width: 800,
  height: 800,
  onRender: () => {},
  devicePixelRatio: 2,
  phi: 0,
  theta: 0.25,
  dark: 0,
  diffuse: 0.5,
  mapSamples: 16000,
  mapBrightness: 1.4,
  baseColor: [1, 1, 1],
  markerColor: [20 / 255, 20 / 255, 21 / 255],
  glowColor: [0.96, 0.95, 0.92],
  markers: [
    { location: [28.6139, 77.209], size: 0.08 }, // New Delhi
    { location: [12.9716, 77.5946], size: 0.06 }, // Bengaluru
    { location: [19.076, 72.8777], size: 0.06 }, // Mumbai
    { location: [51.5072, -0.1276], size: 0.06 }, // London
    { location: [52.52, 13.405], size: 0.05 }, // Berlin
    { location: [40.7128, -74.006], size: 0.07 }, // New York
    { location: [37.7749, -122.4194], size: 0.05 }, // San Francisco
    { location: [-23.5505, -46.6333], size: 0.06 }, // São Paulo
    { location: [6.5244, 3.3792], size: 0.05 }, // Lagos
    { location: [-1.2921, 36.8219], size: 0.05 }, // Nairobi
    { location: [35.6762, 139.6503], size: 0.06 }, // Tokyo
    { location: [1.3521, 103.8198], size: 0.05 }, // Singapore
    { location: [-33.8688, 151.2093], size: 0.05 }, // Sydney
  ],
};

export function ResearchGlobe({ className }: { className?: string }) {
  return <Globe config={CONFIG} className={className} />;
}
