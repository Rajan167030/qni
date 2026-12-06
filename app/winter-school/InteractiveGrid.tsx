"use client";

import { useEffect, useRef } from "react";

const CELL_SIZE = 52;
const INFLUENCE_RADIUS = 135;
const MAX_LIFT = 6;

/**
 * Interactive 3D drafting grid scoped to its relative parent container (Section 1 Hero).
 * Squares subtly extrude outward toward the cursor, revealing a black recess behind each lifted tile.
 */
export function InteractiveGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const container = canvas.parentElement;
    if (!container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarsePointer = window.matchMedia("(pointer: coarse)").matches;

    let width = container.clientWidth;
    let height = container.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let cols = 0;
    let rows = 0;
    let offsetX = 0;
    let offsetY = 0;
    let lifts = new Float32Array(0);

    const pointer = { x: -9999, y: -9999 };
    let rafId = 0;
    let activeLoop = false;

    const resize = () => {
      width = container.clientWidth;
      height = container.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.ceil(width / CELL_SIZE) + 2;
      rows = Math.ceil(height / CELL_SIZE) + 2;
      offsetX = (width % CELL_SIZE) / 2 - CELL_SIZE;
      offsetY = (height % CELL_SIZE) / 2 - CELL_SIZE;
      lifts = new Float32Array(cols * rows);
    };

    const drawStaticGrid = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = "rgba(20, 20, 21, 0.065)";
      ctx.lineWidth = 1;
      ctx.beginPath();

      for (let c = 0; c <= cols; c++) {
        const x = Math.round(offsetX + c * CELL_SIZE) + 0.5;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let r = 0; r <= rows; r++) {
        const y = Math.round(offsetY + r * CELL_SIZE) + 0.5;
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
    };

    const render = () => {
      drawStaticGrid();

      let anyMoving = false;
      const activeCells: Array<{ x: number; y: number; lift: number; strength: number }> = [];

      for (let r = 0; r < rows; r++) {
        const y = offsetY + r * CELL_SIZE;
        const cy = y + CELL_SIZE * 0.5;
        for (let c = 0; c < cols; c++) {
          const x = offsetX + c * CELL_SIZE;
          const cx = x + CELL_SIZE * 0.5;
          const idx = r * cols + c;

          let target = 0;
          if (pointer.x > -9000) {
            const dx = pointer.x - cx;
            const dy = pointer.y - cy;
            const isInside =
              Math.abs(dx) <= CELL_SIZE * 0.5 && Math.abs(dy) <= CELL_SIZE * 0.5;

            if (isInside) {
              target = 1;
            } else {
              const dist = Math.hypot(dx, dy);
              if (dist < INFLUENCE_RADIUS) {
                const t = 1 - dist / INFLUENCE_RADIUS;
                target = 0.45 * t * t;
              }
            }
          }

          const current = lifts[idx];
          const next = current + (target - current) * 0.16;
          lifts[idx] = Math.abs(next) < 0.004 && target === 0 ? 0 : next;

          if (lifts[idx] > 0.008) {
            anyMoving = true;
            activeCells.push({
              x,
              y,
              lift: lifts[idx] * MAX_LIFT,
              strength: lifts[idx],
            });
          } else if (target > 0) {
            anyMoving = true;
          }
        }
      }

      activeCells.sort((a, b) => a.lift - b.lift);

      for (let i = 0; i < activeCells.length; i++) {
        const { x, y, lift, strength } = activeCells[i];
        const size = CELL_SIZE - 1;

        // 1. Black recess revealed behind the lifted square
        ctx.fillStyle = `rgba(18, 18, 20, ${Math.min(0.94, strength * 0.96).toFixed(3)})`;
        ctx.fillRect(x + 0.5, y + 0.5, size, size);

        // 2. Subtle 3D cast depth under the lifted tile
        ctx.fillStyle = `rgba(18, 18, 20, ${(strength * 0.14).toFixed(3)})`;
        ctx.fillRect(x - lift * 0.4, y - lift * 0.4, size, size);

        // 3. Elevated front square coming subtly outward toward the cursor
        const fx = x - lift;
        const fy = y - lift;
        ctx.fillStyle = "#fdfcf9";
        ctx.fillRect(fx, fy, size, size);

        ctx.strokeStyle = `rgba(20, 20, 21, ${(0.14 + strength * 0.28).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(fx + 0.5, fy + 0.5, size - 1, size - 1);
      }

      if (anyMoving) {
        rafId = window.requestAnimationFrame(render);
      } else {
        activeLoop = false;
      }
    };

    const startLoop = () => {
      if (!activeLoop && !reducedMotion && !coarsePointer) {
        activeLoop = true;
        rafId = window.requestAnimationFrame(render);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
      } else {
        pointer.x = -9999;
        pointer.y = -9999;
      }
      startLoop();
    };

    const handlePointerLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
      startLoop();
    };

    const ro = new ResizeObserver(() => {
      resize();
      drawStaticGrid();
    });
    ro.observe(container);

    resize();
    drawStaticGrid();

    if (!reducedMotion && !coarsePointer) {
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
      document.addEventListener("mouseleave", handlePointerLeave);
      window.addEventListener("blur", handlePointerLeave);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
      window.removeEventListener("blur", handlePointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  );
}
