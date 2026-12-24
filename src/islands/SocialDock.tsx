import { Dock, type Item } from '@/lab/dock';

const icons = {
  Email: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  LinkedIn: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
      <path d="M8 10.5V16M8 7.75v.01M12 16v-5.5M12 13a2.25 2.25 0 0 1 4.5 0v3" />
    </>
  ),
  GitHub: (
    <path d="M9 19c-4 1.25-4-2.25-5.5-2.75M15 21.5v-3.4a3 3 0 0 0-.85-2.3c2.8-.3 5.75-1.4 5.75-6.2a4.8 4.8 0 0 0-1.35-3.35 4.5 4.5 0 0 0-.1-3.35s-1.05-.3-3.45 1.3a11.8 11.8 0 0 0-6.2 0C6.4 2.6 5.35 2.9 5.35 2.9a4.5 4.5 0 0 0-.1 3.35A4.8 4.8 0 0 0 3.9 9.6c0 4.8 2.95 5.9 5.75 6.2a3 3 0 0 0-.85 2.3v3.4" />
  ),
  CV: <path d="M12 3.75v10M7.75 9.5 12 13.75l4.25-4.25M4.25 14.5v3.25c0 1.1.9 2 2 2h11.5c1.1 0 2-.9 2-2V14.5" />,
};

interface Props {
  items: ReadonlyArray<{ label: keyof typeof icons; href: string }>;
}

export default function SocialDock({ items }: Props) {
  return (
    <Dock
      label="Contact links"
      items={items.map(
        (item): Item => ({ ...item, icon: icons[item.label], download: item.label === 'CV' })
      )}
    />
  );
}
