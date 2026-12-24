import { useEffect, useState } from 'react';
import { DirectionalLink } from '@/lab/directional-underline';

interface Props {
  items: ReadonlyArray<{ id: string; label: string }>;
}

/** Section links, with the one in view marked as current. */
export default function HeaderNav({ items }: Props) {
  const [current, setCurrent] = useState<string>();

  useEffect(() => {
    const sections = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) setCurrent(visible[0].target.id);
      },
      { rootMargin: '-72px 0px -55% 0px', threshold: 0 }
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-label="Sections" className="hidden gap-4 md:flex lg:gap-6">
      {items.map((item) => (
        <DirectionalLink
          key={item.id}
          href={`#${item.id}`}
          data-nav-link={item.id}
          aria-current={current === item.id ? 'true' : undefined}
          className="py-1 text-sm text-muted transition-colors duration-150 after:bg-accent hover:text-text aria-[current=true]:text-accent"
        >
          {item.label}
        </DirectionalLink>
      ))}
    </nav>
  );
}
