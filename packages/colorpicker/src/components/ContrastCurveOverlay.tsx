import { useEffect, useRef } from 'react';
import { cn } from '@publikit/utils';
import { sampleAaCurve, type AaCurve } from '../lib/contrast';

const DOT_SPACING_CSS = 5;
const DOT_RADIUS_CSS = 0.9;
/** Force at least 2× so 100% Windows scaling still gets a supersampled stroke. */
const MIN_DPR = 2;
const MAX_DPR = 3;

/**
 * Pass/fail boundary drawn on a supersampled canvas in device-pixel space.
 * Drawing in CSS pixels + `setTransform(dpr)` left a staircase on fractional
 * DPRs (1.25 / 1.5); device-pixel polylines stay crisp.
 */
export function ContrastCurveOverlay({
  curve,
  className,
}: {
  curve: AaCurve;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const draw = () => {
      const cssW = wrap.clientWidth;
      const cssH = wrap.clientHeight;
      if (cssW < 2 || cssH < 2) return;

      const dpr = Math.min(Math.max(window.devicePixelRatio || 1, MIN_DPR), MAX_DPR);
      const pixelW = Math.max(1, Math.round(cssW * dpr));
      const pixelH = Math.max(1, Math.round(cssH * dpr));

      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }
      // Lock the CSS size so the bitmap is never stretched by intrinsic sizing.
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, pixelW, pixelH);
      ctx.imageSmoothingEnabled = true;

      const toX = (s: number) => s * pixelW;
      const toY = (v: number) => (1 - v) * pixelH;

      // Fail-region dots — circular in device pixels, never ellipse-stretched.
      const spacing = DOT_SPACING_CSS * dpr;
      const radius = DOT_RADIUS_CSS * dpr;
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      for (let x = spacing * 0.5; x < pixelW; x += spacing) {
        const lower = sampleAaCurve(curve.lower, x / pixelW);
        const upper = sampleAaCurve(curve.upper, x / pixelW);
        for (let y = spacing * 0.5; y < pixelH; y += spacing) {
          const v = 1 - y / pixelH;
          if (v <= lower || v >= upper) continue;
          ctx.moveTo(x + radius, y);
          ctx.arc(x, y, radius, 0, Math.PI * 2);
        }
      }
      ctx.fill();

      // Dense polyline (≈1 vertex per device px) — smoother than a few beziers
      // through slightly noisy control points, and AA'd by the canvas.
      const segments = Math.max(2, pixelW);
      ctx.beginPath();
      for (const samples of [curve.lower, curve.upper]) {
        let started = false;
        for (let i = 0; i <= segments; i++) {
          const s = i / segments;
          const v = sampleAaCurve(samples, s);
          if (v <= 0 || v >= 1) {
            started = false;
            continue;
          }
          if (started) ctx.lineTo(toX(s), toY(v));
          else ctx.moveTo(toX(s), toY(v));
          started = true;
        }
      }

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Soft understroke, then a crisp 1 CSS-px core.
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2.25 * dpr;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 1 * dpr;
      ctx.stroke();
    };

    draw();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(draw);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [curve]);

  return (
    <div
      ref={wrapRef}
      className={cn('pointer-events-none absolute inset-0', className)}
      aria-hidden
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block rtl:-scale-x-100"
        data-slot="color-picker-aa-curve"
      />
    </div>
  );
}
