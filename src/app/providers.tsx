import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CheckCircle, Info, Warning, X, XCircle } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import {
  NavigationGuardContext,
  type NavigationGuardHandler,
} from '@/hooks/useNavigationGuard';
import { ThemeContext, useThemeState } from '@/hooks/useTheme';
import { ToastContext, type ToastPayload } from '@/hooks/useToast';
import { AuthContext } from '@/features/auth/hooks/useAuth';
import { fetchCurrentUser, loginRequest, logoutRequest } from '@/features/auth/api/authApi';
import type { AuthUser, LoginPayload } from '@/features/auth/types/auth.types';
import type { ToastItem, ToastTone } from '@/types/common.types';
import { cn } from '@/lib/cn';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const DEFAULT_TOAST_DURATION = 4500;

const toastToneMeta: Record<
  ToastTone,
  { iconClassName: string; progressClassName: string; icon: ReactNode }
> = {
  success: {
    iconClassName: 'text-success',
    progressClassName: 'bg-success',
    icon: <CheckCircle size={18} weight="regular" />,
  },
  warning: {
    iconClassName: 'text-warning',
    progressClassName: 'bg-warning',
    icon: <Warning size={18} weight="regular" />,
  },
  danger: {
    iconClassName: 'text-danger',
    progressClassName: 'bg-danger',
    icon: <XCircle size={18} weight="regular" />,
  },
  info: {
    iconClassName: 'text-info',
    progressClassName: 'bg-info',
    icon: <Info size={18} weight="regular" />,
  },
};

function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (payload: ToastPayload) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const durationMs = payload.durationMs ?? DEFAULT_TOAST_DURATION;
      const item: ToastItem = {
        id,
        title: payload.title,
        description: payload.description,
        tone: payload.tone ?? 'info',
        durationMs,
        actionLabel: payload.actionLabel,
        onAction: payload.onAction,
      };
      setToasts((prev) => [...prev.slice(-3), item]);
      window.setTimeout(() => {
        dismiss(id);
      }, durationMs);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ notify, dismiss }), [notify, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 mx-auto flex w-auto max-w-sm flex-col gap-3 sm:right-4 sm:left-auto sm:mx-0 sm:w-full"
      >
        {toasts.map((toast) => {
          const meta = toastToneMeta[toast.tone];
          const progressStyle = {
            '--toast-duration': `${toast.durationMs ?? DEFAULT_TOAST_DURATION}ms`,
          } as CSSProperties;

          return (
            <div
              key={toast.id}
              role="status"
              data-slot="toast"
              className="group/toast pointer-events-auto relative w-full overflow-hidden rounded-2xl border border-border bg-surface text-on-surface shadow-lg select-none transition-transform duration-200"
            >
              <div className="flex items-center gap-3 p-4">
                <span
                  data-slot="toast-icon"
                  className={cn('shrink-0 flex items-center', meta.iconClassName)}
                  aria-hidden="true"
                >
                  {meta.icon}
                </span>

                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="text-sm font-medium text-on-surface leading-snug">
                    {toast.title}
                  </p>
                  {toast.description && (
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {toast.description}
                    </p>
                  )}
                </div>

                {toast.actionLabel && toast.onAction && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="shrink-0"
                    onClick={() => {
                      toast.onAction?.();
                      dismiss(toast.id);
                    }}
                  >
                    {toast.actionLabel}
                  </Button>
                )}

                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  aria-label="Tutup notifikasi"
                  className="relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-on-surface-variant hover:bg-elevation-2 hover:text-on-surface transition-colors"
                >
                  <X size={15} weight="bold" aria-hidden="true" />
                </button>
              </div>

              <div className="h-[2.5px] w-full bg-elevation-2 overflow-hidden" aria-hidden="true">
                <div
                  style={progressStyle}
                  onAnimationEnd={() => dismiss(toast.id)}
                  className={cn('toast-progress-bar h-full w-full', meta.progressClassName)}
                />
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

function ThemeProvider({ children }: { children: ReactNode }) {
  const themeState = useThemeState();
  return <ThemeContext.Provider value={themeState}>{children}</ThemeContext.Provider>;
}

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const current = await fetchCurrentUser();
      setUser(current);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (payload: LoginPayload): Promise<AuthUser> => {
    const session = await loginRequest(payload);
    setUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(async () => {
    await logoutRequest();
    setUser(null);
    queryClient.clear();
  }, []);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      logout,
      refreshUser,
    }),
    [user, isLoading, login, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function NavigationGuardProvider({ children }: { children: ReactNode }) {
  const guardRef = useRef<NavigationGuardHandler | null>(null);

  const setNavigationGuard = useCallback((handler: NavigationGuardHandler | null) => {
    guardRef.current = handler;
  }, []);

  const attemptNavigation = useCallback((proceed: () => void) => {
    const guard = guardRef.current;
    if (guard && guard(proceed)) {
      return true;
    }
    proceed();
    return false;
  }, []);

  const value = useMemo(
    () => ({ setNavigationGuard, attemptNavigation }),
    [setNavigationGuard, attemptNavigation],
  );

  return (
    <NavigationGuardContext.Provider value={value}>
      {children}
    </NavigationGuardContext.Provider>
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <NavigationGuardProvider>
            <AuthProvider>{children}</AuthProvider>
          </NavigationGuardProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
