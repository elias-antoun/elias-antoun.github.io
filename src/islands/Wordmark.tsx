import { useScramble } from '@/lab/text-scramble';

export default function Wordmark({ name }: { name: string }) {
  const { ref, scramble } = useScramble<HTMLSpanElement>(name);
  return (
    <a
      href="#top"
      onPointerEnter={scramble}
      onFocus={scramble}
      className="wordmark relative text-sm whitespace-nowrap"
    >
      {/* Holds the width, so the scramble's changing letters move nothing. */}
      <span className="opacity-0">{name}</span>
      <span ref={ref} aria-hidden className="pointer-events-none absolute top-0 left-0">
        {name}
      </span>
    </a>
  );
}
