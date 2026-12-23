import { Moon, Sun } from '@phosphor-icons/react';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/cn';

export interface ThemeToggleProps {
  className?: string;
  compact?: boolean;
}

export function ThemeToggle({ className, compact = false }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
      aria-pressed={isDark}
      title={isDark ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
      className={cn(
        'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-on-surface',
        'transition-colors duration-150 hover:bg-elevation-2 active:bg-elevation-3',
        compact && 'w-10 px-0',
        className,
      )}
    >
      {isDark ? (
        <Sun size={18} weight="regular" aria-hidden="true" />
      ) : (
        <Moon size={18} weight="regular" aria-hidden="true" />
      )}
      {!compact && <span>{isDark ? 'Terang' : 'Gelap'}</span>}
    </button>
  );
}
