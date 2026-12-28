import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  CaretLeft,
  CaretRight,
  ClockCounterClockwise,
  Files,
  Layout,
  MagnifyingGlass,
  Moon,
  SealCheck,
  ShieldCheck,
  SignOut,
  SquaresFour,
  Sun,
  UsersThree,
  X,
} from '@phosphor-icons/react';
import logoSmUrl from '@/assets/logo-sm.png';
import { useNavigationGuard } from '@/hooks/useNavigationGuard';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/cn';
import type { AuthUser } from '@/features/auth/types/auth.types';
import type { UserRole } from '@/types/common.types';

interface NavDestination {
  to: string;
  label: string;
  icon: ReactNode;
  roles: UserRole[];
  end?: boolean;
  matchActive?: (pathname: string) => boolean;
}

interface NavGroup {
  title: string;
  items: NavDestination[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: '',
    items: [
      {
        to: '/',
        label: 'Dashboard',
        icon: <SquaresFour size={19} weight="regular" />,
        roles: ['OWNER'],
        end: true,
      },
    ],
  },
  {
    title: 'Operasional',
    items: [
      {
        to: '/documents',
        label: 'Dokumen Bercap',
        icon: <Files size={19} weight="regular" />,
        roles: ['OWNER', 'OPERATOR'],
        end: true,
        matchActive: (pathname) =>
          pathname === '/documents' ||
          pathname === '/documents/new' ||
          pathname.startsWith('/documents/verify'),
      },
      {
        to: '/templates',
        label: 'Template Dokumen',
        icon: <Layout size={19} weight="regular" />,
        roles: ['OWNER', 'OPERATOR'],
      },
      {
        to: '/verify-document',
        label: 'Verifikasi Dokumen',
        icon: <ShieldCheck size={19} weight="regular" />,
        roles: ['OWNER', 'OPERATOR'],
      },
    ],
  },
  {
    title: 'Tata Kelola',
    items: [
      {
        to: '/stamps',
        label: 'Master Cap',
        icon: <SealCheck size={19} weight="regular" />,
        roles: ['OWNER'],
      },
      {
        to: '/users',
        label: 'Akun & Izin Cap',
        icon: <UsersThree size={19} weight="regular" />,
        roles: ['OWNER'],
      },
      {
        to: '/audit-logs',
        label: 'Audit Log',
        icon: <ClockCounterClockwise size={19} weight="regular" />,
        roles: ['OWNER'],
      },
    ],
  },
];

function getInitials(name: string): string {
  const parts = name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'EC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function RailTooltip({ label }: { label: string }) {
  return (
    <span
      role="tooltip"
      className={cn(
        'pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium shadow-lg',
        'opacity-0 -translate-x-1 transition-all duration-150 group-hover/rail:opacity-100 group-hover/rail:translate-x-0 group-focus-visible/rail:opacity-100 group-focus-visible/rail:translate-x-0',
        'bg-[#18181b] text-white dark:bg-white dark:text-[#18181b]',
      )}
    >
      {label}
    </span>
  );
}

export interface SidebarProps {
  user: AuthUser;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onExpandAndFocusSearch?: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
}

export function Sidebar({
  user,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onLogout,
}: SidebarProps) {
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const { attemptNavigation } = useNavigationGuard();
  const [menuQuery, setMenuQuery] = useState('');
  const searchRef = useRef<HTMLInputElement | null>(null);
  const focusSearchAfterExpandRef = useRef(false);

  // Pintasan keyboard "/" untuk memfokuskan pencarian menu
  useEffect(() => {
    const handleGlobalKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      event.preventDefault();
      if (collapsed) {
        focusSearchAfterExpandRef.current = true;
        onToggleCollapse();
      } else {
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [collapsed, onToggleCollapse]);

  useEffect(() => {
    if (!collapsed && focusSearchAfterExpandRef.current) {
      focusSearchAfterExpandRef.current = false;
      const timer = window.setTimeout(() => searchRef.current?.focus(), 180);
      return () => window.clearTimeout(timer);
    }
  }, [collapsed]);

  const visibleGroups = useMemo(() => {
    const q = menuQuery.trim().toLowerCase();
    return NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.roles.includes(user.role) &&
          (!q || item.label.toLowerCase().includes(q) || group.title.toLowerCase().includes(q)),
      ),
    })).filter((group) => group.items.length > 0);
  }, [user.role, menuQuery]);

  const roleLabel = user.role === 'OWNER' ? 'Owner' : 'Operator';
  const initials = getInitials(user.name);

  const handleCollapsedSearchClick = () => {
    focusSearchAfterExpandRef.current = true;
    onToggleCollapse();
  };

  const renderPanel = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <div
        className={cn(
          'relative flex h-full flex-col border transition-[width,border-radius] duration-300 ease-out',
          'border-black/[0.08] shadow-[0_18px_42px_-18px_rgba(32,12,16,0.22)]',
          'dark:border-white/[0.09] dark:shadow-[0_22px_48px_-16px_rgba(0,0,0,0.65)]',
          isCompact ? 'w-[68px] rounded-[34px]' : 'w-[268px] rounded-[24px]',
          isMobileDrawer && 'w-[276px] max-w-[85vw] rounded-[24px]',
        )}
      >
        {/* Lapisan latar frosted + pendaran halus merah brand di bagian bawah (terpotong sesuai radius shell) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden bg-[#FAFAFB]/95 dark:bg-[#141517]/95 backdrop-blur-md"
        >
          <div
            className="absolute inset-x-0 bottom-0 h-56 dark:hidden"
            style={{
              background:
                'radial-gradient(125% 68% at 50% 108%, rgba(158, 11, 15, 0.14) 0%, rgba(158, 11, 15, 0.04) 48%, transparent 78%)',
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-60 hidden dark:block"
            style={{
              background:
                'radial-gradient(125% 68% at 50% 108%, rgba(158, 11, 15, 0.34) 0%, rgba(94, 33, 41, 0.14) 50%, transparent 80%)',
            }}
          />
        </div>

        {/* Tombol Expand melayang di tepi kanan saat sidebar diciutkan */}
        {!isMobileDrawer && isCompact && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={false}
            aria-label="Luaskan bilah navigasi"
            className={cn(
              'group/rail absolute -right-3 top-[22px] z-30 flex h-6 w-6 items-center justify-center rounded-full border transition-colors duration-150',
              'bg-white text-on-surface border-black/10 shadow-md hover:bg-elevation-1',
              'dark:bg-[#232225] dark:text-white dark:border-white/15 dark:hover:bg-[#2e2c30]',
            )}
          >
            <CaretRight size={12} weight="bold" aria-hidden="true" />
            <RailTooltip label="Luaskan" />
          </button>
        )}

        {/* Header Brand */}
        <div
          className={cn(
            'relative z-10 flex items-center pt-4 pb-3',
            isCompact ? 'justify-center px-2.5' : 'justify-between px-4',
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-white p-1 shadow-xs ring-1 ring-black/10 dark:ring-white/15">
              <img
                src={logoSmUrl}
                alt="Logo EM Mesinindo emma_cap"
                width={32}
                height={32}
                className="h-8 w-8 object-contain"
              />
            </div>

            {!isCompact && (
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold tracking-tight text-on-surface dark:text-white">
                  emma_cap
                </p>
                <p className="truncate text-[11px] text-on-surface-variant dark:text-zinc-400">
                  Cap Digital Resmi
                </p>
              </div>
            )}
          </div>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup menu navigasi"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-black/[0.08] bg-white text-on-surface hover:bg-elevation-2 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-200 dark:hover:bg-white/10"
            >
              <X size={16} weight="bold" aria-hidden="true" />
            </button>
          ) : (
            !isCompact && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-expanded={true}
                aria-label="Ciutkan bilah navigasi"
                title="Ciutkan navigasi"
                className={cn(
                  'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors duration-150',
                  'border-black/[0.08] bg-white text-on-surface-variant shadow-xs hover:text-on-surface hover:bg-elevation-1',
                  'dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:bg-white/12 dark:hover:text-white',
                )}
              >
                <CaretLeft size={13} weight="bold" aria-hidden="true" />
              </button>
            )
          )}
        </div>

        {/* Pencarian Menu Cepat */}
        <div className={cn('relative z-10 pb-3', isCompact ? 'px-3 flex justify-center' : 'px-3.5')}>
          {isCompact ? (
            <button
              type="button"
              onClick={handleCollapsedSearchClick}
              aria-label="Cari menu navigasi"
              className={cn(
                'group/rail relative flex h-10 w-10 items-center justify-center rounded-xl transition-colors duration-150',
                'bg-black/[0.045] text-on-surface-variant hover:bg-black/[0.08] hover:text-on-surface',
                'dark:bg-white/[0.06] dark:text-zinc-400 dark:hover:bg-white/[0.11] dark:hover:text-white',
              )}
            >
              <MagnifyingGlass size={18} weight="regular" aria-hidden="true" />
              <RailTooltip label="Cari menu (/)" />
            </button>
          ) : (
            <div className="relative flex items-center">
              <MagnifyingGlass
                size={15}
                weight="regular"
                aria-hidden="true"
                className="pointer-events-none absolute left-3 text-on-surface-variant dark:text-zinc-400"
              />
              <input
                ref={searchRef}
                type="text"
                inputMode="search"
                enterKeyHint="search"
                value={menuQuery}
                onChange={(event) => setMenuQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    setMenuQuery('');
                    searchRef.current?.blur();
                  }
                }}
                placeholder="Cari menu..."
                aria-label="Cari menu navigasi"
                className={cn(
                  'h-10 w-full rounded-xl border border-transparent pl-9 pr-9 text-xs transition-colors',
                  'bg-black/[0.045] text-on-surface placeholder:text-on-surface-variant/75 focus:border-outline/40 focus:bg-white focus:outline-none',
                  'dark:bg-white/[0.055] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-white/15 dark:focus:bg-white/[0.08]',
                )}
              />
              {menuQuery ? (
                <button
                  type="button"
                  onClick={() => setMenuQuery('')}
                  aria-label="Hapus pencarian menu"
                  className="absolute right-2 flex h-6 w-6 items-center justify-center rounded-md text-on-surface-variant hover:bg-black/10 dark:text-zinc-400 dark:hover:bg-white/10"
                >
                  <X size={12} weight="bold" aria-hidden="true" />
                </button>
              ) : (
                <kbd
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 flex h-5 w-5 items-center justify-center rounded-md border border-black/10 bg-white/80 font-mono text-[10px] font-medium text-on-surface-variant dark:border-white/12 dark:bg-white/[0.06] dark:text-zinc-400"
                >
                  /
                </kbd>
              )}
            </div>
          )}
        </div>

        {/* Daftar Menu Navigasi (menu tetap sesuai PRD) */}
        <nav
          aria-label="Navigasi utama"
          className={cn(
            'relative z-10 flex-1 space-y-3 py-1',
            isCompact ? 'overflow-visible px-3' : 'overflow-y-auto px-3',
          )}
        >
          {isCompact && (
            <div className="mx-auto h-px w-5 bg-black/[0.08] dark:bg-white/[0.12]" aria-hidden="true" />
          )}

          {visibleGroups.length === 0 ? (
            !isCompact && (
              <p className="px-3 py-4 text-xs text-on-surface-variant dark:text-zinc-400">
                Menu "{menuQuery}" tidak ditemukan.
              </p>
            )
          ) : (
            visibleGroups.map((group, groupIndex) => (
              <div key={group.title || `group-${groupIndex}`} className="space-y-1">
                {isCompact ? (
                  groupIndex > 0 && (
                    <div
                      className="mx-auto my-2.5 h-px w-5 bg-black/[0.08] dark:bg-white/[0.12]"
                      aria-hidden="true"
                    />
                  )
                ) : (
                  group.title && (
                    <p className="px-2.5 pt-2 pb-1 text-[11px] font-medium text-on-surface-variant/80 dark:text-zinc-500">
                      {group.title}
                    </p>
                  )
                )}

                <ul className="space-y-1">
                  {group.items.map((item) => (
                    <li key={item.to} className={cn(isCompact && 'flex justify-center')}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        onClick={(event) => {
                          if (item.to === location.pathname) {
                            if (isMobileDrawer) onCloseMobile();
                            return;
                          }
                          const blocked = attemptNavigation(() => {
                            if (isMobileDrawer) onCloseMobile();
                            navigate(item.to);
                          });
                          if (blocked) {
                            event.preventDefault();
                          } else if (isMobileDrawer) {
                            onCloseMobile();
                          }
                        }}
                        aria-label={isCompact ? item.label : undefined}
                        className={({ isActive }) => {
                          const active = item.matchActive
                            ? item.matchActive(location.pathname)
                            : isActive;
                          return cn(
                            'group/rail relative flex items-center rounded-xl border text-[13.5px] transition-colors duration-150',
                            isCompact
                              ? 'h-10 w-10 justify-center px-0'
                              : 'min-h-[42px] w-full gap-3 px-3 py-2',
                            active
                              ? cn(
                                  'font-semibold',
                                  'bg-primary-container/65 text-on-primary-container border-primary/20 shadow-[0_1px_2px_rgba(96,6,8,0.06)]',
                                  'dark:bg-white/[0.09] dark:text-white dark:border-white/[0.12]',
                                )
                              : cn(
                                  'border-transparent font-medium',
                                  'text-on-surface/85 hover:bg-black/[0.045] hover:text-on-surface',
                                  'dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white',
                                ),
                          );
                        }}
                      >
                        <span className="shrink-0 flex items-center" aria-hidden="true">
                          {item.icon}
                        </span>
                        {!isCompact && <span className="truncate">{item.label}</span>}
                        {isCompact && <RailTooltip label={item.label} />}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </nav>

        {/* Footer: Toggle Mode Gelap & Kartu Profil / Keluar */}
        <div
          className={cn(
            'relative z-10 mt-auto pt-3 pb-3.5 space-y-2.5',
            isCompact ? 'px-3 flex flex-col items-center' : 'px-3.5',
          )}
        >
          <div
            className={cn(
              'h-px bg-black/[0.07] dark:bg-white/[0.09]',
              isCompact ? 'w-5 mx-auto' : 'w-full',
            )}
            aria-hidden="true"
          />

          {/* Baris Toggle Tema (Switch seperti video) */}
          {isCompact ? (
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              aria-pressed={isDark}
              className={cn(
                'group/rail relative flex h-10 w-10 items-center justify-center rounded-xl transition-colors duration-150',
                'text-on-surface-variant hover:bg-black/[0.05] hover:text-on-surface',
                'dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-white',
              )}
            >
              {isDark ? (
                <Sun size={19} weight="regular" aria-hidden="true" />
              ) : (
                <Moon size={19} weight="regular" aria-hidden="true" />
              )}
              <RailTooltip label={isDark ? 'Mode terang' : 'Mode gelap'} />
            </button>
          ) : (
            <div className="flex min-h-10 items-center justify-between gap-2 rounded-xl px-2.5 py-1.5">
              <span className="flex items-center gap-2.5 text-[13px] font-medium text-on-surface dark:text-zinc-200">
                {isDark ? (
                  <Sun size={18} weight="regular" aria-hidden="true" className="text-on-surface-variant dark:text-zinc-300" />
                ) : (
                  <Moon size={18} weight="regular" aria-hidden="true" className="text-on-surface-variant dark:text-zinc-300" />
                )}
                <span>Mode gelap</span>
              </span>

              <button
                type="button"
                role="switch"
                aria-checked={isDark}
                aria-label="Aktifkan mode gelap"
                onClick={toggleTheme}
                className={cn(
                  'relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full p-0.5 transition-colors duration-200',
                  isDark ? 'bg-primary' : 'bg-black/15 dark:bg-white/20',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'block h-[18px] w-[18px] rounded-full bg-white shadow-xs transition-transform duration-200',
                    isDark ? 'translate-x-4 bg-on-primary' : 'translate-x-0',
                  )}
                />
              </button>
            </div>
          )}

          <div
            className={cn(
              'h-px bg-black/[0.07] dark:bg-white/[0.09]',
              isCompact ? 'w-5 mx-auto' : 'w-full',
            )}
            aria-hidden="true"
          />

          {/* Kartu Profil Akun + Keluar */}
          {isCompact ? (
            <div className="flex flex-col items-center gap-2 pt-0.5">
              <div
                tabIndex={0}
                aria-label={`${user.name} (${roleLabel})`}
                className="group/rail relative flex h-9 w-9 items-center justify-center rounded-full bg-primary-container text-xs font-semibold text-on-primary-container ring-1 ring-black/10 dark:ring-white/15"
              >
                <span>{initials}</span>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#FAFAFB] bg-success dark:border-[#141517]"
                />
                <RailTooltip label={`${user.name} (${roleLabel})`} />
              </div>

              <button
                type="button"
                onClick={() => {
                  attemptNavigation(() => {
                    onLogout();
                  });
                }}
                aria-label="Keluar dari akun"
                className={cn(
                  'group/rail relative flex h-9 w-9 items-center justify-center rounded-xl transition-colors duration-150',
                  'text-on-surface-variant hover:bg-danger-container hover:text-on-danger-container',
                  'dark:text-zinc-400 dark:hover:bg-danger-container dark:hover:text-on-danger-container',
                )}
              >
                <SignOut size={17} weight="regular" aria-hidden="true" />
                <RailTooltip label="Keluar" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container text-xs font-semibold text-on-primary-container ring-1 ring-black/10 dark:ring-white/15">
                  <span>{initials}</span>
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#FAFAFB] bg-success dark:border-[#141517]"
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-on-surface dark:text-white">
                    {user.name}
                  </p>
                  <p className="truncate text-[11px] text-on-surface-variant dark:text-zinc-400">
                    {roleLabel} | {user.email}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  attemptNavigation(() => {
                    onLogout();
                  });
                }}
                aria-label="Keluar dari akun"
                title="Keluar"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-on-surface-variant hover:bg-danger-container hover:text-on-danger-container transition-colors dark:text-zinc-400"
              >
                <SignOut size={16} weight="regular" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <aside className="relative z-30 hidden lg:block shrink-0 p-3 pr-1.5">
        <div className="sticky top-3 h-[calc(100vh-1.5rem)]">{renderPanel(false)}</div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex p-3 bg-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              onCloseMobile();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi seluler"
            className="h-full"
          >
            {renderPanel(true)}
          </div>
        </div>
      )}
    </>
  );
}
