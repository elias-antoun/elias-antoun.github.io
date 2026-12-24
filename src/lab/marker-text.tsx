// Adapted from ui lab's testimonial-highlight by Yash Bavadiya (xevrion). MIT, see ./LICENSE.
// https://lab.xevrion.dev/lab/testimonial-highlight
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/cn";

type Line = { x: number; y: number; w: number; h: number };

// A marker covers about this many pixels a second: slow enough to watch the
// stroke travel, quick enough that a long phrase is done in about a second.
const MARKER_SPEED = 620;
// Where the swipe starts after the quote begins fading up, so the stroke
// lands on text you can already read.
const MARK_DELAY = 380;
// The stroke covers the middle of the line box, not all of it, the way a
// real highlighter sits over the x-height and leaves the leading clear.
const COVER_TOP = 0.2;
const COVER = 0.7;
// Ink runs slightly past the words at both ends, like a hand that starts a
// hair early and lifts a hair late.
const OVERSHOOT = 4;

// Seeded so the same line always gets the same ragged edge, on the server
// and the client alike.
function random(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// A highlighter stroke: a chisel tip leaves slanted ends, and the edges
// wobble a little along the way, top and bottom independently.
function strokePath(w: number, h: number, seed: number) {
  const next = random(seed);
  const step = 10;
  const wobble = () => (next() - 0.5) * 2.2;
  const top: string[] = [];
  const bottom: string[] = [];
  const slant = h * 0.28;
  for (let x = slant; x <= w; x += step) {
    top.push(`${x.toFixed(1)} ${(1.2 + wobble()).toFixed(1)}`);
  }
  top.push(`${w.toFixed(1)} ${(1 + wobble()).toFixed(1)}`);
  for (let x = w - slant; x >= 0; x -= step) {
    bottom.push(`${x.toFixed(1)} ${(h - 1.2 + wobble()).toFixed(1)}`);
  }
  bottom.push(`0 ${(h - 1 + wobble()).toFixed(1)}`);
  return `M${top.join(" L")} L${bottom.join(" L")} Z`;
}

/** A paragraph with one phrase swiped by a highlighter when it scrolls into view. */
export function MarkerText({
  text: quote,
  highlight,
  className,
}: {
  text: string;
  /** Must appear in `text` exactly as written. */
  highlight: string;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const textRef = useRef<HTMLParagraphElement>(null);
  const markRef = useRef<HTMLElement>(null);
  const strokes = useRef<(SVGSVGElement | null)[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const drawn = useRef(false);
  const play = useInView(textRef, { amount: 0.6, once: true });
  const filterId = useId().replace(/:/g, "");

  const at = quote.indexOf(highlight);
  const before = at >= 0 ? quote.slice(0, at) : quote;
  const after = at >= 0 ? quote.slice(at + highlight.length) : "";

  // One rect per line the phrase wraps onto, in the paragraph's own space.
  // Remeasured on resize, since a new width rewraps the words.
  useLayoutEffect(() => {
    const text = textRef.current;
    const mark = markRef.current;
    if (!text || !mark) return;
    const measure = () => {
      const base = text.getBoundingClientRect();
      // Client rects are in screen pixels, after every ancestor's transform.
      // Dividing by the on-screen scale puts them back in the paragraph's own
      // space, so the marks still land when the whole card is scaled, as in
      // the index preview. Subtracting the paragraph's rect removes the
      // fade-up's offset.
      const scale = base.width / text.offsetWidth || 1;
      const rects = [...mark.getClientRects()].filter((r) => r.width > 1);
      setLines(
        rects.map((r) => ({
          x: (r.left - base.left) / scale - OVERSHOOT,
          y: (r.top - base.top) / scale + (r.height / scale) * COVER_TOP,
          w: r.width / scale + OVERSHOOT * 2,
          h: (r.height / scale) * COVER,
        })),
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(text);
    return () => ro.disconnect();
  }, []);

  // Draws line by line, left to right, each at the same pen speed so a
  // short last line takes less time than a long first one.
  useEffect(() => {
    const svgs = strokes.current
      .slice(0, lines.length)
      .filter(Boolean) as SVGSVGElement[];
    if (!play || !svgs.length) return;
    if (drawn.current || reduceMotion) {
      svgs.forEach((s) => (s.style.clipPath = "inset(0 0 0 0)"));
      drawn.current = true;
      return;
    }
    let delay = MARK_DELAY;
    const runs = svgs.map((svg, i) => {
      const duration = (lines[i].w / MARKER_SPEED) * 1000;
      const first = i === 0;
      const last = i === svgs.length - 1;
      // The pen accelerates off the first word and slows onto the last;
      // lines in between run at an even speed so the stroke reads as one.
      const easing =
        first && last
          ? "cubic-bezier(0.45, 0, 0.3, 1)"
          : first
            ? "cubic-bezier(0.45, 0, 1, 1)"
            : last
              ? "cubic-bezier(0, 0, 0.3, 1)"
              : "linear";
      const run = svg.animate(
        [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
        { duration, delay, easing, fill: "forwards" },
      );
      delay += duration;
      return run;
    });
    const lastRun = runs[runs.length - 1];
    lastRun.onfinish = () => {
      svgs.forEach((s) => (s.style.clipPath = "inset(0 0 0 0)"));
      runs.forEach((r) => r.cancel());
      drawn.current = true;
    };
    return () => {
      lastRun.onfinish = null;
      runs.forEach((r) => r.cancel());
    };
  }, [play, lines, reduceMotion]);

  return (
      <p
        ref={textRef}
        className={cn("relative isolate", className)}
      >
        <svg aria-hidden className="absolute size-0">
          {/* Highlighter ink is uneven: a little streaking along the stroke
              and edges that bleed into the paper fibres. */}
          <filter id={filterId} x="-2%" y="-20%" width="104%" height="140%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.05 0.3"
              numOctaves={2}
              seed={3}
              result="grain"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="grain"
              scale={1.6}
              result="edge"
            />
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.006 0.5"
              numOctaves={1}
              seed={9}
              result="streak"
            />
            <feColorMatrix
              in="streak"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.45 1.15"
              result="mask"
            />
            <feComposite in="edge" in2="mask" operator="in" />
          </filter>
        </svg>
        {lines.map((line, i) => (
          <svg
            key={`${i}-${Math.round(line.w)}`}
            ref={(el) => void (strokes.current[i] = el)}
            aria-hidden
            className="pointer-events-none absolute -z-10 overflow-visible"
            style={{
              left: line.x,
              top: line.y,
              width: line.w,
              height: line.h,
              // Always mounts undrawn; the draw effect reveals it, instantly
              // if this quote was already marked before a rewrap.
              clipPath: "inset(0 100% 0 0)",
            }}
            viewBox={`0 0 ${line.w} ${line.h}`}
          >
            <path
              d={strokePath(line.w, line.h, (i + 1) * 97 + quote.length)}
              filter={`url(#${filterId})`}
              // Highlighter ink is a physical material, so it keeps its
              // colour: bright fluorescent yellow on paper, a deep gold in
              // dark mode so light text on it stays readable.
              className="fill-[oklch(0.91_0.17_100)] opacity-80 dark:fill-[oklch(0.5_0.11_88)] dark:opacity-90"
            />
          </svg>
        ))}
        <span>{before}</span>
        <mark ref={markRef} className="bg-transparent text-inherit">
          {highlight}
        </mark>
        <span>{after}</span>
      </p>
  );
}
