import { CommandPalette, LineIcon, type Command } from '@/lab/command-palette';
import { OPEN_PALETTE, openProject } from '@/lib/site-events';
import { toggleTheme } from '@/lib/use-theme';

interface Props {
  sections: ReadonlyArray<{ id: string; label: string }>;
  projects: ReadonlyArray<{ id: string; title: string }>;
  links: ReadonlyArray<{ label: string; href: string }>;
  email: string;
}

const icons = {
  section: <path d="M3 5h10M3 8h10M3 11h6" />,
  project: <path d="M8 2.5 13 5.25v5.5L8 13.5l-5-2.75v-5.5zM3 5.25 8 8l5-2.75M8 8v5.5" />,
  download: <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />,
  mail: <path d="M2.5 4h11v8h-11zM2.5 4.5 8 9l5.5-4.5" />,
  theme: <path d="M8 2.75a5.25 5.25 0 1 0 0 10.5zM8 2.75a5.25 5.25 0 0 1 0 10.5" />,
  link: <path d="M5 11 11 5M6 5h5v5" />,
};
const icon = (name: keyof typeof icons) => <LineIcon>{icons[name]}</LineIcon>;

export default function SiteSearch({ sections, projects, links, email }: Props) {
  const entries: Array<Command & { run: () => void }> = [
    ...sections.map((s) => ({
      id: `section-${s.id}`,
      group: 'Go to',
      label: s.label,
      icon: icon('section'),
      run: () => {
        location.hash = s.id;
      },
    })),
    {
      id: 'cv',
      group: 'Actions',
      label: 'Download CV',
      icon: icon('download'),
      run: () => document.querySelector<HTMLElement>('a[download]')?.click(),
    },
    {
      id: 'email',
      group: 'Actions',
      label: 'Send an email',
      icon: icon('mail'),
      run: () => {
        location.href = email;
      },
    },
    {
      id: 'theme',
      group: 'Actions',
      label: 'Switch light or dark theme',
      icon: icon('theme'),
      run: toggleTheme,
    },
    ...links.map((l) => ({
      id: `link-${l.label}`,
      group: 'Actions',
      label: `Open ${l.label}`,
      icon: icon('link'),
      run: () => window.open(l.href, '_blank', 'noopener'),
    })),
    ...projects.map((p) => ({
      id: `project-${p.id}`,
      group: 'Projects',
      label: p.title,
      icon: icon('project'),
      run: () => openProject(p.id),
    })),
  ];

  return (
    <CommandPalette
      commands={entries}
      onRun={(command) => entries.find((e) => e.id === command.id)?.run()}
      placeholder="Search sections and projects"
      openEvent={OPEN_PALETTE}
    />
  );
}
