import { useScramble } from '@/lab/text-scramble';

export default function Wordmark({ name }: { name: string }) {
  const { ref, scramble } = useScramble<HTMLSpanElement>(name);
  return (
    <a
      href="#top"
      onPointerEnter={scramble}
      onFocus={scramble}
      className="wordmark text-sm whitespace-nowrap"
    >
      <span className="sr-only">{name}</span>
      <span ref={ref} aria-hidden className="pointer-events-none">
        {name}
      </span>
    </a>
  );
}
