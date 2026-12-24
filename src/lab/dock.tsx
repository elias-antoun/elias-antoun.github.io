// Adapted from ui lab's dock by Yash Bavadiya (xevrion). MIT, see ./LICENSE.
// https://lab.xevrion.dev/lab/dock
import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
  type Transition,
} from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/cn";

const REST = 40;
const PEAK = 72;
// How far from the cursor, in px, an icon still feels the pull.
const REACH = 140;
// Light mass so the icons keep up with a fast cursor; low damping leaves a
// small settle, which is what makes the dock feel springy rather than scripted.
const SIZE_SPRING = { mass: 0.1, stiffness: 170, damping: 12 };
// The first label waits so a cursor passing through doesn't flash one.
const TOOLTIP_DELAY = 300;
// The launch: two hops, the second lower, like something being thrown up
// and caught. 700ms is well past the UI budget on purpose: it is the
// "starting up" signal itself, it happens once per app, and input is never
// blocked while it plays.
const HOP: { y: number[]; transition: Transition } = {
  y: [0, -22, 0, -9, 0],
  // Up fast and down with gravity; each landing is the quickest part.
  transition: {
    duration: 0.7,
    times: [0, 0.3, 0.55, 0.78, 1],
    ease: ["easeOut", "easeIn", "easeOut", "easeIn"],
  },
};
// Squashes on each landing, so the icon reads as having weight.
const SQUASH: { scaleX: number[]; scaleY: number[]; transition: Transition } =
  {
    scaleY: [1, 1.04, 0.9, 1.02, 0.96, 1],
    scaleX: [1, 0.97, 1.08, 0.99, 1.03, 1],
    transition: { duration: 0.7, times: [0, 0.3, 0.55, 0.7, 0.8, 1] },
  };

export type Item = {
  href: string;
  download?: boolean; label: string; icon: React.ReactNode };
type Tip = { label: string; instant: boolean };

export function Dock({
  items,
  label = "Dock",
}: {
  items: Item[];
  label?: string;
}) {
  const reduceMotion = useReducedMotion();
  const mouseX = useMotionValue(Infinity);
  const [tip, setTip] = useState<Tip | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const showTip = (label: string) => {
    clearTimeout(timer.current);
    // Once a label is up, moving along the dock swaps it with no delay and no
    // animation, so scanning the icons feels instant.
    if (tip) setTip({ label, instant: true });
    else
      timer.current = setTimeout(
        () => setTip({ label, instant: false }),
        TOOLTIP_DELAY,
      );
  };

  const hideTip = () => {
    clearTimeout(timer.current);
    setTip(null);
  };

  return (
    <nav
      aria-label={label}
      className="flex h-16 items-end gap-2 rounded-full bg-surface px-3 pb-3 shadow-raised"
      onPointerMove={(e) => {
        if (reduceMotion || e.pointerType === "touch") return;
        mouseX.set(e.clientX);
      }}
      onPointerLeave={() => {
        mouseX.set(Infinity);
        hideTip();
      }}
    >
      {items.map((item) => (
        <DockItem
          key={item.label}
          item={item}
          mouseX={mouseX}
          tip={tip?.label === item.label ? tip : null}
          onEnter={() => showTip(item.label)}
          onFocus={() => setTip({ label: item.label, instant: false })}
          onBlur={hideTip}
        />
      ))}
    </nav>
  );
}

function DockItem({
  item,
  mouseX,
  tip,
  onEnter,
  onFocus,
  onBlur,
}: {
  item: Item;
  mouseX: MotionValue<number>;
  tip: Tip | null;
  onEnter: () => void;
  onFocus: () => void;
  onBlur: () => void;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduceMotion = useReducedMotion();
  const hop = useRef<AnimationPlaybackControls[]>([]);
  useEffect(() => () => hop.current.forEach((a) => a.stop()), []);

  const distance = useTransform(mouseX, (x) => {
    const box = ref.current?.getBoundingClientRect();
    return box ? x - box.left - box.width / 2 : Infinity;
  });
  const target = useTransform(distance, [-REACH, 0, REACH], [REST, PEAK, REST]);
  const size = useSpring(target, SIZE_SPRING);
  const iconSize = useTransform(size, (s) => s * 0.45);

  const launch = () => {
    if (reduceMotion || !ref.current) return;
    hop.current.forEach((a) => a.stop());
    hop.current = [
      animate(ref.current, { y: HOP.y }, HOP.transition),
      animate(
        ref.current,
        { scaleX: SQUASH.scaleX, scaleY: SQUASH.scaleY },
        SQUASH.transition,
      ),
    ];
  };

  // Width and height animate instead of scale on purpose: the neighbours have
  // to move apart, and a transform would let the icons overlap instead.
  return (
    <span className="relative flex shrink-0">
      <motion.a
        ref={ref}
        href={item.href}
        aria-label={item.label}
        {...(item.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...(item.download ? { download: true } : {})}
        // Lands on its base, so the squash spreads along the dock.
        style={{ width: size, height: size, originY: 1 }}
        className="relative flex shrink-0 items-center justify-center rounded-full bg-background text-foreground shadow-raised outline-hidden transition-[scale] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-foreground active:scale-[0.96]"
        onPointerEnter={(e) => {
          if (e.pointerType !== "touch") onEnter();
        }}
        onClick={launch}
        onFocus={onFocus}
        onBlur={onBlur}
      >
        <motion.svg
          viewBox="0 0 24 24"
          style={{ width: iconSize, height: iconSize }}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          {item.icon}
        </motion.svg>
      </motion.a>
      {/* Outside the button, so the label holds still while the icon hops. */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute bottom-full left-1/2 mb-3 -translate-x-1/2 rounded-md bg-foreground px-2 py-1 text-xs font-medium whitespace-nowrap text-background transition-[opacity,translate] duration-150 ease-out",
          tip ? "opacity-100" : "translate-y-1 opacity-0",
          tip?.instant && "transition-none",
        )}
      >
        {item.label}
      </span>
    </span>
  );
}
