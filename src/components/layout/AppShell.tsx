import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { RouteSkeleton } from './RouteSkeleton';
import { useAuth } from '@/features/auth/hooks/useAuth';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/documents': 'Riwayat Dokumen Bercap',
  '/documents/new': 'Workspace Pembubuhan Cap',
  '/templates': 'Template Dokumen',
  '/verify-document': 'Verifikasi Dokumen',
  '/stamps': 'Master Cap Organisasi',
  '/users': 'Manajemen Akun & Izin Cap',
  '/audit-logs': 'Audit Log Aktivitas',
};

export function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settledPath, setSettledPath] = useState<string>('');
  const mobileTriggerRef = useRef<HTMLButtonElement | null>(null);

  const isRouteTransitioning = settledPath !== location.pathname;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSettledPath(location.pathname);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  const pageTitle = location.pathname.startsWith('/documents/verify')
    ? 'Detail Verifikasi Dokumen'
    : location.pathname.startsWith('/verify-document')
      ? 'Verifikasi Dokumen'
      : (ROUTE_TITLES[location.pathname] ?? 'EMMA CAP');

  useEffect(() => {
    document.title = `${pageTitle} | EMMA CAP`;
  }, [pageTitle]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        mobileTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileMenuOpen]);

  const handleCloseMobile = () => {
    setMobileMenuOpen(false);
    mobileTriggerRef.current?.focus();
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  if (!user) return null;

  const isStudioRoute = location.pathname === '/documents/new';

  return (
    <div className="min-h-screen flex bg-background text-on-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-on-primary"
      >
        Lompat ke konten utama
      </a>

      <Sidebar
        user={user}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={handleCloseMobile}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          user={user}
          pageTitle={pageTitle}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          mobileMenuTriggerRef={mobileTriggerRef}
        />

        <main
          id="main-content"
          className={
            isStudioRoute
              ? 'flex-1 min-w-0 px-3 pt-2 pb-3 lg:px-6 lg:pl-2.5'
              : 'flex-1 min-w-0 px-4 py-5 lg:px-6 lg:pl-3 lg:py-6 max-w-7xl w-full mx-auto'
          }
        >
          {isRouteTransitioning ? (
            <RouteSkeleton pathname={location.pathname} />
          ) : (
            <Outlet />
          )}
        </main>
      </div>
    </div>
  );
}
