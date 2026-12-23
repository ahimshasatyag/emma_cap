import type { RefObject } from 'react';
import { List, Moon, Sun } from '@phosphor-icons/react';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/cn';
import type { AuthUser } from '@/features/auth/types/auth.types';

export interface TopbarProps {
  user: AuthUser;
  pageTitle: string;
  onOpenMobileMenu: () => void;
  mobileMenuTriggerRef: RefObject<HTMLButtonElement | null>;
}

export function Topbar({
  user,
  pageTitle,
  onOpenMobileMenu,
  mobileMenuTriggerRef,
}: TopbarProps) {
  const { isDark, toggleTheme } = useTheme();
  const roleLabel = user.role === 'OWNER' ? 'Owner' : 'Operator';

  return (
    <div className="sticky top-0 z-20 px-3 pt-3 pb-1 lg:px-6 lg:pl-2.5">
      <header
        className={cn(
          'relative flex h-[60px] items-center justify-between gap-3 rounded-[20px] border px-3.5 lg:px-5 transition-colors duration-200',
          'border-black/[0.08] shadow-[0_14px_34px_-18px_rgba(32,12,16,0.2)]',
          'dark:border-white/[0.09] dark:shadow-[0_18px_38px_-16px_rgba(0,0,0,0.6)]',
        )}
      >
        {/* Lapisan latar frosted + pendaran halus merah brand selaras dengan sidebar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden bg-[#FAFAFB]/95 dark:bg-[#141517]/95 backdrop-blur-md"
        >
          <div
            className="absolute inset-y-0 right-0 w-72 dark:hidden"
            style={{
              background:
                'radial-gradient(110% 130% at 105% 50%, rgba(158, 11, 15, 0.1) 0%, rgba(158, 11, 15, 0.025) 52%, transparent 80%)',
            }}
          />
          <div
            className="absolute inset-y-0 right-0 w-80 hidden dark:block"
            style={{
              background:
                'radial-gradient(110% 130% at 105% 50%, rgba(158, 11, 15, 0.26) 0%, rgba(94, 33, 41, 0.1) 52%, transparent 80%)',
            }}
          />
        </div>

        {/* Sisi Kiri: Tombol Drawer Seluler + Breadcrumb Judul Halaman */}
        <div className="relative z-10 flex items-center gap-3 min-w-0">
          <button
            ref={mobileMenuTriggerRef}
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Buka menu navigasi"
            className={cn(
              'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors lg:hidden',
              'border-black/[0.08] bg-white text-on-surface shadow-xs hover:bg-elevation-1',
              'dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-200 dark:hover:bg-white/12',
            )}
          >
            <List size={19} weight="bold" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-on-surface dark:text-white">
              {pageTitle}
            </p>
          </div>
        </div>

        {/* Sisi Kanan: Pill Peran + Toggle Tema Seluler */}
        <div className="relative z-10 flex items-center gap-2 shrink-0">
          <div
            className={cn(
              'inline-flex min-h-9 items-center gap-2 rounded-xl border px-3 py-1 text-xs font-medium',
              user.role === 'OWNER'
                ? 'border-primary/20 bg-primary-container/55 text-on-primary-container dark:border-white/[0.12] dark:bg-white/[0.08] dark:text-white'
                : 'border-black/[0.08] bg-black/[0.035] text-on-surface dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-200',
            )}
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-success shrink-0"
            />
            <span>{roleLabel}</span>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            aria-pressed={isDark}
            className={cn(
              'inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors lg:hidden',
              'border-black/[0.08] bg-white text-on-surface hover:bg-elevation-1',
              'dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-200 dark:hover:bg-white/12',
            )}
          >
            {isDark ? (
              <Sun size={18} weight="regular" aria-hidden="true" />
            ) : (
              <Moon size={18} weight="regular" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>
    </div>
  );
}
