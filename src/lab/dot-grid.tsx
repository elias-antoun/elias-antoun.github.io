// Adapted from ui lab's dot-grid by Yash Bavadiya (xevrion). MIT, see ./LICENSE.
// https://lab.xevrion.dev/lab/dot-grid
import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/cn";

const SPACING = 24;
const DOT = 1.5;
// Dots within this radius feel the cursor; falloff is quadratic to the edge.
const FIELD = 88;
// Far enough to read as a push, small enough that neighbours never overlap.
const PUSH = 7;
const GROW = 1.3;
// Slightly underdamped (ratio about 0.7), so dots spring back with a hint of
// give instead of sliding home.
const STIFFNESS = 170;
const DAMPING = 18;
// A click ring crosses the 480px grid in about 0.9s.
const RING_SPEED = 620;
const RING_WIDTH = 22;
const RING_PUSH = 9;
const REST = 0.01;

// How far a pushed dot can stray from its cell, in cells; redrawing this much
// around the moving dots covers everything they were painted over.
const MARGIN = 2;

type Region = { c0: number; c1: number; r0: number; r1: number };
type Ring = { x: number; y: number; born: number };

export function DotGrid({ className }: { className?: string }) {
  const reduce = useReducedMotion() ?? false;
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!wrap || !canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let startX = 0;
    let startY = 0;
    // The cells still displaced or moving; null when every dot is home.
    let active: Region | null = null;
    // Flat typed arrays keep the per-frame loop allocation free.
    let baseX = new Float32Array(0);
    let baseY = new Float32Array(0);
    let offX = new Float32Array(0);
    let offY = new Float32Array(0);
    let velX = new Float32Array(0);
    let velY = new Float32Array(0);
    let size = new Float32Array(0);
    let velSize = new Float32Array(0);

    let pointer: { x: number; y: number } | null = null;
    let rings: Ring[] = [];
    let frameId = 0;
    let last = 0;
    let visible = true;
    let dim = "";
    let lit = "";

    const readColors = () => {
      // Computed colors resolve light-dark(), which a raw custom property doesn't.
      dim = getComputedStyle(canvas).color;
      lit = getComputedStyle(wrap).color;
    };

    const layout = () => {
      const dpr = window.devicePixelRatio || 1;
      width = wrap.clientWidth;
      height = wrap.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.floor(width / SPACING);
      rows = Math.floor(height / SPACING);
      // Centre the lattice so the margins match on every side.
      startX = (width - (cols - 1) * SPACING) / 2;
      startY = (height - (rows - 1) * SPACING) / 2;
      active = null;
      const count = cols * rows;
      baseX = new Float32Array(count);
      baseY = new Float32Array(count);
      offX = new Float32Array(count);
      offY = new Float32Array(count);
      velX = new Float32Array(count);
      velY = new Float32Array(count);
      size = new Float32Array(count);
      velSize = new Float32Array(count);
      for (let r = 0, i = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++, i++) {
          baseX[i] = startX + c * SPACING;
          baseY[i] = startY + r * SPACING;
        }
      }
    };

    const everything = (): Region => ({ c0: 0, c1: cols - 1, r0: 0, r1: rows - 1 });

    // Repaints one block of cells. Its edges fall midway between dots, so the
    // resting dots around it are never cut.
    const draw = (region = everything()) => {
      const c0 = Math.max(0, region.c0 - MARGIN);
      const c1 = Math.min(cols - 1, region.c1 + MARGIN);
      const r0 = Math.max(0, region.r0 - MARGIN);
      const r1 = Math.min(rows - 1, region.r1 + MARGIN);
      const left = c0 === 0 ? 0 : startX + (c0 - 0.5) * SPACING;
      const top = r0 === 0 ? 0 : startY + (r0 - 0.5) * SPACING;
      const right = c1 === cols - 1 ? width : startX + (c1 + 0.5) * SPACING;
      const bottom = r1 === rows - 1 ? height : startY + (r1 + 0.5) * SPACING;
      ctx.clearRect(left, top, right - left, bottom - top);

      ctx.fillStyle = dim;
      // Resting dots sit back as texture; the lit pass supplies the contrast.
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      for (let r = r0; r <= r1; r++) {
        for (let i = r * cols + c0; i <= r * cols + c1; i++) {
          const x = baseX[i] + offX[i];
          const y = baseY[i] + offY[i];
          const radius = DOT * (1 + (reduce ? 0 : GROW) * size[i]);
          ctx.moveTo(x + radius, y);
          ctx.arc(x, y, radius, 0, Math.PI * 2);
        }
      }
      ctx.fill();
      // Only the few energised dots get a second, brighter pass.
      ctx.fillStyle = lit;
      for (let r = r0; r <= r1; r++) {
        for (let i = r * cols + c0; i <= r * cols + c1; i++) {
          const s = size[i];
          if (s < 0.02) continue;
          ctx.globalAlpha = Math.min(1, s);
          ctx.beginPath();
          ctx.arc(
            baseX[i] + offX[i],
            baseY[i] + offY[i],
            DOT * (1 + (reduce ? 0 : GROW) * s),
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    // The cells a pointer reaches, joined with the ones still settling.
    const reach = (): Region | null => {
      if (rings.length > 0) return everything();
      if (!pointer) return active;
      const cell = (v: number, start: number, n: number) =>
        Math.min(n - 1, Math.max(0, Math.round((v - start) / SPACING)));
      const near = {
        c0: cell(pointer.x - FIELD, startX, cols),
        c1: cell(pointer.x + FIELD, startX, cols),
        r0: cell(pointer.y - FIELD, startY, rows),
        r1: cell(pointer.y + FIELD, startY, rows),
      };
      return active
        ? {
            c0: Math.min(near.c0, active.c0),
            c1: Math.max(near.c1, active.c1),
            r0: Math.min(near.r0, active.r0),
            r1: Math.max(near.r1, active.r1),
          }
        : near;
    };

    const step = (now: number) => {
      // Clamped so a dropped frame or a background tab can't explode the spring.
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const t = now / 1000;
      rings = rings.filter(
        (ring) => (t - ring.born) * RING_SPEED < Math.hypot(width, height) + RING_WIDTH,
      );

      let moving = rings.length > 0;
      const region = reach();
      if (!region) {
        frameId = 0;
        return;
      }
      let c0 = cols;
      let c1 = -1;
      let r0 = rows;
      let r1 = -1;
      for (let r = region.r0; r <= region.r1; r++) {
        for (let c = region.c0; c <= region.c1; c++) {
          const i = r * cols + c;
          let targetX = 0;
          let targetY = 0;
          let targetSize = 0;
          if (pointer) {
            const dx = baseX[i] - pointer.x;
            const dy = baseY[i] - pointer.y;
            const d = Math.hypot(dx, dy);
            if (d < FIELD) {
              const f = (1 - d / FIELD) ** 2;
              targetSize = f;
              if (!reduce && d > 0.001) {
                targetX = (dx / d) * PUSH * f;
                targetY = (dy / d) * PUSH * f;
              }
            }
          }
          for (const ring of rings) {
            const dx = baseX[i] - ring.x;
            const dy = baseY[i] - ring.y;
            const d = Math.hypot(dx, dy);
            const radius = (t - ring.born) * RING_SPEED;
            const band = Math.exp(-(((d - radius) / RING_WIDTH) ** 2));
            // The ring weakens as it spreads, like a real shockwave.
            const fade = Math.max(0, 1 - radius / Math.hypot(width, height));
            const f = band * fade;
            if (f < 0.01 || d < 0.001) continue;
            targetX += (dx / d) * RING_PUSH * f;
            targetY += (dy / d) * RING_PUSH * f;
            targetSize = Math.max(targetSize, f);
          }

          velX[i] += (STIFFNESS * (targetX - offX[i]) - DAMPING * velX[i]) * dt;
          velY[i] += (STIFFNESS * (targetY - offY[i]) - DAMPING * velY[i]) * dt;
          velSize[i] += (STIFFNESS * (targetSize - size[i]) - DAMPING * velSize[i]) * dt;
          offX[i] += velX[i] * dt;
          offY[i] += velY[i] * dt;
          size[i] = Math.max(0, size[i] + velSize[i] * dt);

          // Settled means at its target, not at home: a resting cursor costs nothing.
          if (
            Math.abs(targetX - offX[i]) > REST ||
            Math.abs(targetY - offY[i]) > REST ||
            Math.abs(targetSize - size[i]) > REST ||
            Math.abs(velX[i]) > REST ||
            Math.abs(velY[i]) > REST ||
            Math.abs(velSize[i]) > REST
          ) {
            moving = true;
          } else if (targetSize === 0 && targetX === 0 && targetY === 0) {
            // Home: exactly at rest, so it drops out of the active region.
            offX[i] = offY[i] = velX[i] = velY[i] = size[i] = velSize[i] = 0;
            continue;
          }
          if (c < c0) c0 = c;
          if (c > c1) c1 = c;
          if (r < r0) r0 = r;
          if (r > r1) r1 = r;
        }
      }
      active = c1 < 0 ? null : { c0, c1, r0, r1 };
      draw(region);
      frameId = moving && visible ? requestAnimationFrame(step) : 0;
    };

    // Sleeps when everything settles; any input wakes it.
    const wake = () => {
      if (frameId || !visible) return;
      last = performance.now();
      frameId = requestAnimationFrame(step);
    };

    // The dots sit behind other content, so they listen on the area they
    // decorate rather than on the canvas underneath it.
    const field = wrap.closest<HTMLElement>("[data-dot-field]") ?? canvas;

    const local = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointer = local(e);
      wake();
    };
    const onLeave = () => {
      pointer = null;
      wake();
    };
    const onDown = (e: PointerEvent) => {
      if (reduce || e.button !== 0) return;
      // Three rings at once is already a lot; older ones make way.
      rings = [...rings.slice(-2), { ...local(e), born: performance.now() / 1000 }];
      wake();
    };

    readColors();
    layout();
    draw();

    const resize = new ResizeObserver(() => {
      layout();
      draw();
    });
    resize.observe(wrap);

    const repaint = () =>
      requestAnimationFrame(() => {
        readColors();
        if (!frameId) draw();
      });
    const theme = new MutationObserver(repaint);
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", repaint);

    // Offscreen, the loop pauses entirely.
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else if (frameId) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      }
    });
    seen.observe(wrap);

    field.addEventListener("pointermove", onMove);
    field.addEventListener("pointerleave", onLeave);
    field.addEventListener("pointerdown", onDown);

    return () => {
      cancelAnimationFrame(frameId);
      resize.disconnect();
      theme.disconnect();
      seen.disconnect();
      scheme.removeEventListener("change", repaint);
      field.removeEventListener("pointermove", onMove);
      field.removeEventListener("pointerleave", onLeave);
      field.removeEventListener("pointerdown", onDown);
    };
  }, [reduce]);

  return (
    <div
      ref={wrapRef}
      aria-hidden
      className={cn(
        "relative aspect-[3/2] w-[min(480px,100%)] overflow-hidden rounded-2xl bg-surface text-foreground shadow-raised",
        className,
      )}
    >
      <canvas
        ref={canvasRef}
        aria-hidden
        className="absolute inset-0 size-full touch-manipulation text-muted"
      />
    </div>
  );
}
