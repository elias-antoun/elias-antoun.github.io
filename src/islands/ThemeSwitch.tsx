import { ThemeToggle } from '@/lab/theme-toggle';
import { setTheme, useTheme } from '@/lib/use-theme';

export default function ThemeSwitch() {
  const theme = useTheme();
  return (
    <ThemeToggle
      id="theme-toggle"
      dark={theme === 'dark'}
      onChange={(dark) => setTheme(dark ? 'dark' : 'light')}
    />
  );
}
