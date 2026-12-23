import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { AuditLogsSkeleton } from '@/features/audit-logs/skeleton/AuditLogsSkeleton';
import { DashboardSkeleton } from '@/features/dashboard/skeleton/DashboardSkeleton';
import { DocumentsListSkeleton } from '@/features/documents/skeleton/DocumentsListSkeleton';
import { DocumentVerificationDetailSkeleton } from '@/features/documents/skeleton/DocumentVerificationDetailSkeleton';
import { StampsSkeleton } from '@/features/stamps/skeleton/StampsSkeleton';
import { UsersSkeleton } from '@/features/users/skeleton/UsersSkeleton';
import { VerifySkeleton } from '@/features/verify/skeleton/VerifySkeleton';

export interface RouteSkeletonProps {
  pathname: string;
}

export function RouteSkeleton({ pathname }: RouteSkeletonProps) {
  if (pathname === '/') {
    return <DashboardSkeleton />;
  }

  if (pathname === '/documents') {
    return (
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 pt-5 pb-3 sm:px-6">
          <div className="space-y-2">
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <Skeleton className="h-10 w-40 rounded-lg shrink-0" />
        </div>
        <div className="px-5 py-3 sm:px-6 grid grid-cols-1 sm:grid-cols-[1fr_220px] gap-3">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
        <DocumentsListSkeleton rows={5} />
      </Card>
    );
  }

  if (pathname === '/documents/new') {
    return (
      <div className="max-w-7xl mx-auto py-3">
        <Card padding="none" className="overflow-hidden">
          <div className="px-5 pt-5 pb-2 sm:px-6 space-y-2">
            <Skeleton className="h-7 w-64" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <div className="p-6">
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        </Card>
      </div>
    );
  }

  if (pathname.startsWith('/documents/verify')) {
    return (
      <Card padding="none" className="overflow-hidden divide-y divide-border">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 px-5 py-5 sm:px-6">
          <div className="space-y-2.5">
            <Skeleton className="h-9 w-48 rounded-lg" />
            <Skeleton className="h-7 w-60" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-32 rounded-lg" />
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
        </div>
        <DocumentVerificationDetailSkeleton />
      </Card>
    );
  }

  if (pathname.startsWith('/verify-document')) {
    const hasToken =
      pathname.length > '/verify-document'.length &&
      pathname !== '/verify-document/' &&
      !pathname.endsWith('/cek-dokumen');
    return <VerifySkeleton variant="page" hasToken={hasToken} />;
  }

  if (pathname === '/stamps') {
    return (
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 pt-5 pb-3 sm:px-6">
          <div className="space-y-2">
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <Skeleton className="h-10 w-36 rounded-lg shrink-0" />
        </div>
        <div className="px-5 py-3 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <Skeleton className="h-11 w-64 rounded-xl" />
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_170px] gap-2.5 w-full lg:w-[420px]">
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>
        <StampsSkeleton cards={6} />
      </Card>
    );
  }

  if (pathname === '/users') {
    return (
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 pt-5 pb-3 sm:px-6">
          <div className="space-y-2">
            <Skeleton className="h-7 w-60" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <Skeleton className="h-10 w-40 rounded-lg shrink-0" />
        </div>
        <div className="px-5 py-3 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <Skeleton className="h-11 w-72 rounded-xl" />
          <Skeleton className="h-10 w-full md:w-72 rounded-lg" />
        </div>
        <UsersSkeleton mode="accounts" rows={5} />
      </Card>
    );
  }

  if (pathname === '/audit-logs') {
    return (
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 pt-5 pb-3 sm:px-6">
          <div className="space-y-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <Skeleton className="h-10 w-36 rounded-lg shrink-0" />
        </div>
        <div className="px-5 py-3 sm:px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1fr_200px_160px_160px] gap-3">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
        <AuditLogsSkeleton rows={6} />
      </Card>
    );
  }

  return <DashboardSkeleton />;
}
