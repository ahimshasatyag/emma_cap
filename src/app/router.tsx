import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { DocumentsListPage } from '@/features/documents/pages/DocumentsListPage';
import { NewDocumentPage } from '@/features/documents/pages/NewDocumentPage';
import { DocumentVerificationDetailPage } from '@/features/documents/pages/DocumentVerificationDetailPage';
import { StampsPage } from '@/features/stamps/pages/StampsPage';
import { DocumentTemplatesPage } from '@/features/templates/pages/DocumentTemplatesPage';
import { UsersPage } from '@/features/users/pages/UsersPage';
import { AuditLogsPage } from '@/features/audit-logs/pages/AuditLogsPage';
import { VerifyPage } from '@/features/verify/pages/VerifyPage';
import type { UserRole } from '@/types/common.types';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Spinner label="Memeriksa sesi akun..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}

function RoleGuard({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: ReactNode;
}) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/documents" replace />;
  }

  return <>{children}</>;
}

function VerifyRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const { token } = useParams<{ token: string }>();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Spinner label="Memeriksa sesi akun..." />
      </div>
    );
  }

  if (isAuthenticated) {
    const target =
      token && token !== 'cek-dokumen'
        ? `/verify-document/${encodeURIComponent(token)}`
        : '/verify-document';
    return <Navigate to={target} replace />;
  }

  return <VerifyPage />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/verify/:token" element={<VerifyRoute />} />
        <Route path="/verify" element={<VerifyRoute />} />

        <Route
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route
            path="/"
            element={
              <RoleGuard allowedRoles={['OWNER']}>
                <DashboardPage />
              </RoleGuard>
            }
          />
          <Route
            path="/documents"
            element={
              <RoleGuard allowedRoles={['OWNER', 'OPERATOR']}>
                <DocumentsListPage />
              </RoleGuard>
            }
          />
          <Route
            path="/documents/new"
            element={
              <RoleGuard allowedRoles={['OWNER', 'OPERATOR']}>
                <NewDocumentPage />
              </RoleGuard>
            }
          />
          <Route
            path="/documents/verify/:token"
            element={
              <RoleGuard allowedRoles={['OWNER', 'OPERATOR']}>
                <DocumentVerificationDetailPage />
              </RoleGuard>
            }
          />
          <Route
            path="/templates"
            element={
              <RoleGuard allowedRoles={['OWNER', 'OPERATOR']}>
                <DocumentTemplatesPage />
              </RoleGuard>
            }
          />
          <Route
            path="/verify-document"
            element={
              <RoleGuard allowedRoles={['OWNER', 'OPERATOR']}>
                <VerifyPage embedded />
              </RoleGuard>
            }
          />
          <Route
            path="/verify-document/:token"
            element={
              <RoleGuard allowedRoles={['OWNER', 'OPERATOR']}>
                <VerifyPage embedded />
              </RoleGuard>
            }
          />
          <Route
            path="/stamps"
            element={
              <RoleGuard allowedRoles={['OWNER']}>
                <StampsPage />
              </RoleGuard>
            }
          />
          <Route
            path="/users"
            element={
              <RoleGuard allowedRoles={['OWNER']}>
                <UsersPage />
              </RoleGuard>
            }
          />
          <Route
            path="/audit-logs"
            element={
              <RoleGuard allowedRoles={['OWNER']}>
                <AuditLogsPage />
              </RoleGuard>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
