import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { AuditLogsSkeleton } from '@/features/audit-logs/skeleton/AuditLogsSkeleton';
import { DashboardSkeleton } from '@/features/dashboard/skeleton/DashboardSkeleton';
import { DocumentsListSkeleton } from '@/features/documents/skeleton/DocumentsListSkeleton';
import { DocumentVerificationDetailSkeleton } from '@/features/documents/skeleton/DocumentVerificationDetailSkeleton';
import { PdfWorkspaceSkeleton } from '@/features/documents/skeleton/PdfWorkspaceSkeleton';
import { StampsSkeleton } from '@/features/stamps/skeleton/StampsSkeleton';
import { DocumentTemplatesSkeleton } from '@/features/templates/skeleton/DocumentTemplatesSkeleton';
import { UsersSkeleton } from '@/features/users/skeleton/UsersSkeleton';
import { VerifySkeleton } from '@/features/verify/skeleton/VerifySkeleton';

export interface RouteSkeletonProps {
  pathname: string;
}

export function RouteSkeleton({ pathname }: RouteSkeletonProps) {
  if (pathname === '/') {
    return <DashboardSkeleton />;
  }

  /* 1. Dokumen Bercap */
  if (pathname === '/documents') {
    return (
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 pt-5 pb-3 sm:px-6">
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="h-10 w-44 rounded-lg shrink-0" />
        </div>

        <div className="px-5 py-3 sm:px-6 grid grid-cols-1 sm:grid-cols-[1fr_220px] gap-3">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>

        <DocumentsListSkeleton rows={5} />
      </Card>
    );
  }

  /* 2. Workspace Pembubuhan Cap */
  if (pathname === '/documents/new') {
    return (
      <div className="max-w-7xl mx-auto py-3">
        <Card padding="none" className="overflow-hidden">
          <div className="px-6 pt-5">
            <Skeleton className="h-9 w-24 rounded-lg" />
          </div>
          <div className="p-6 pt-4">
            <PdfWorkspaceSkeleton variant="dropzone" />
          </div>
        </Card>
      </div>
    );
  }

  /* Detail Verifikasi Dokumen */
  if (pathname.startsWith('/documents/verify')) {
    return (
      <Card padding="none" className="overflow-hidden divide-y divide-border">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 px-5 py-5 sm:px-6">
          <div className="space-y-2.5">
            <Skeleton className="h-9 w-24 rounded-lg" />
            <div className="space-y-1.5">
              <Skeleton className="h-7 w-64 max-w-full" />
              <Skeleton className="h-4 w-96 max-w-full" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-9 w-36 rounded-lg" />
            <Skeleton className="h-9 w-32 rounded-lg" />
          </div>
        </div>
        <DocumentVerificationDetailSkeleton />
      </Card>
    );
  }

  /* Template Dokumen */
  if (pathname === '/templates') {
    return (
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 pt-5 pb-3 sm:px-6">
          <Skeleton className="h-8 w-56 max-w-full" />
          <Skeleton className="h-10 w-40 rounded-lg shrink-0" />
        </div>

        <div className="px-5 py-3 sm:px-6 grid grid-cols-1 sm:grid-cols-[1fr_210px] gap-3">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>

        <DocumentTemplatesSkeleton cards={3} />
      </Card>
    );
  }

  /* 3. Verifikasi Dokumen */
  if (pathname.startsWith('/verify-document')) {
    const hasToken =
      pathname.length > '/verify-document'.length &&
      pathname !== '/verify-document/' &&
      !pathname.endsWith('/cek-dokumen');
    return <VerifySkeleton variant="page" hasToken={hasToken} />;
  }

  /* 4. Master Cap Organisasi */
  if (pathname === '/stamps') {
    return (
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 pt-5 pb-3 sm:px-6">
          <Skeleton className="h-8 w-60 max-w-full" />
        </div>

        <div className="px-5 py-3 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-elevation-1 p-1 self-start">
            <Skeleton className="h-9 w-40 rounded-lg" />
            <Skeleton className="h-9 w-32 rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_170px] gap-2.5 w-full lg:w-auto lg:min-w-[420px]">
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>

        <StampsSkeleton cards={3} />
      </Card>
    );
  }

  /* 5. Manajemen Akun & Izin Cap */
  if (pathname === '/users') {
    return (
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 pt-5 pb-3 sm:px-6">
          <Skeleton className="h-8 w-72 max-w-full" />
          <Skeleton className="h-10 w-44 rounded-lg shrink-0" />
        </div>

        <div className="px-5 py-3 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-elevation-1 p-1 self-start">
            <Skeleton className="h-9 w-36 rounded-lg" />
            <Skeleton className="h-9 w-36 rounded-lg" />
          </div>
          <Skeleton className="h-10 w-full md:w-72 rounded-lg" />
        </div>

        <UsersSkeleton mode="accounts" rows={5} />
      </Card>
    );
  }

  /* 6. Audit Log Aktivitas */
  if (pathname === '/audit-logs') {
    return (
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 pt-5 pb-3 sm:px-6">
          <Skeleton className="h-8 w-52 max-w-full" />
          <Skeleton className="h-10 w-36 rounded-lg shrink-0" />
        </div>

        <div className="px-5 py-3 sm:px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1fr_230px_160px_160px] gap-3 items-end">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-52 max-w-full" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>

        <AuditLogsSkeleton rows={6} />
      </Card>
    );
  }

  return <DashboardSkeleton />;
}
