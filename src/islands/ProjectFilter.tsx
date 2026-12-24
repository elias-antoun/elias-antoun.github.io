import { useRef, useState } from 'react';
import { Odometer } from '@/lab/odometer';
import { SegmentedControl } from '@/lab/segmented-control';
import { useReducedMotion } from '@/lib/use-reduced-motion';

const ALL = 'All';
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';

interface Props {
  areas: readonly string[];
  total: number;
}

/**
 * Filters the cards Astro rendered, which carry their areas in data-areas.
 * The survivors slide to their new places, as in ui lab's filter-list.
 */
export default function ProjectFilter({ areas, total }: Props) {
  const [area, setArea] = useState(ALL);
  const [count, setCount] = useState(total);
  const reduceMotion = useReducedMotion();
  const running = useRef<Animation[]>([]);

  const show = (next: string) => {
    setArea(next);
    running.current.forEach((a) => a.cancel());
    const cards = [...document.querySelectorAll<HTMLElement>('#projects [data-areas]')];
    const before = new Map(
      cards.filter((c) => !c.hidden).map((c) => [c, c.getBoundingClientRect()])
    );

    for (const card of cards) {
      card.hidden = next !== ALL && !card.dataset.areas!.split('|').includes(next);
    }
    document.querySelectorAll<HTMLElement>('#projects [data-project-group]').forEach((group) => {
      group.hidden = !group.querySelector('[data-areas]:not([hidden])');
    });
    const shown = cards.filter((c) => !c.hidden);
    setCount(shown.length);
    if (reduceMotion) return;

    running.current = shown.map((card) => {
      const was = before.get(card);
      const now = card.getBoundingClientRect();
      return was
        ? card.animate(
            [
              { transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` },
              { transform: 'none' },
            ],
            { duration: 250, easing: EASE }
          )
        : card.animate(
            [
              { opacity: 0, transform: 'scale(0.97)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 200, easing: EASE }
          );
    });
  };

  return (
    <div className="mb-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-4">
      {/* Padding leaves room for the control's ring and shadow, which the
          sideways scroll on narrow phones would otherwise clip. */}
      <div className="-mx-6 max-w-[calc(100%+3rem)] overflow-x-auto px-6 py-2 [scrollbar-width:none]">
        <SegmentedControl
          label="Filter projects by area"
          options={[ALL, ...areas]}
          value={area}
          onChange={show}
        />
      </div>
      <div className="flex items-center gap-2.5 text-sm text-muted">
        <Odometer value={count} digits={2} className="gap-0.5 rounded-xl p-1 text-lg [&>div]:rounded-lg" />
        {count === 1 ? 'project' : 'projects'}
      </div>
    </div>
  );
}
