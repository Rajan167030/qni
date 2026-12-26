"use client";

import { useEffect, useRef } from "react";

/**
 * Decorative torus-knot wireframe drawn once onto a canvas, in ink tones that
 * match the site's monochrome palette. Rotation is a CSS animation, so nothing
 * is redrawn per frame.
 */
export function QuantumKnot({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;

    const { sin, cos, PI } = Math;
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.save();
    c.translate(750, 675);
    c.rotate(-0.55);

    const strands = 120;
    for (let i = 0; i < strands; i++) {
      const v = (2 * PI * i) / strands;
      c.beginPath();
      for (let j = 0; j <= 720; j++) {
        const u = (2 * PI * j) / 720;
        const w = v + 3 * u;
        const r = 421 + 164 * cos(w) + 50 * cos(3 * u);
        const k = 172 * sin(w) + 140 * sin(2 * u);
        const x = r * cos(u);
        const y = 0.68 * r * sin(u) + 0.73 * k;
        const z = 0.73 * r * sin(u) - 0.68 * k;
        c.lineTo(x, y);
        if (j % 6 === 0) {
          // Points nearer the viewer are darker, giving the wireframe depth.
          c.fillStyle = `rgba(20,20,21,${Math.max(0.05, 0.22 + 0.00035 * z)})`;
          c.fillRect(x, y, 2, 2);
        }
      }
      c.strokeStyle = i % 12 === 0 ? "rgba(20,20,21,0.32)" : "rgba(20,20,21,0.06)";
      c.lineWidth = 1.1;
      c.stroke();
    }
    c.restore();
  }, []);

  return (
    <canvas
      ref={ref}
      width={1500}
      height={1350}
      aria-hidden="true"
      className={className}
    />
  );
}
