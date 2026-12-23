import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowSquareOut,
  Check,
  DownloadSimple,
  Eye,
  LinkSimple,
  Prohibit,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { fetchVerificationByToken } from '@/features/verify/api/verifyApi';
import { VerificationResultCard } from '@/features/verify/components/VerificationResultCard';
import { LocalHashChecker } from '@/features/verify/components/LocalHashChecker';
import { useToast } from '@/hooks/useToast';
import {
  createStampedPdfBlobUrl,
  fetchDocuments,
  revokeDocument,
  triggerStampedPdfDownload,
} from '../api/documentsApi';
import { RevokeModal } from '../components/RevokeModal';
import { DocumentVerificationDetailSkeleton } from '../skeleton/DocumentVerificationDetailSkeleton';

export function DocumentVerificationDetailPage() {
  const { token = '' } = useParams<{ token: string }>();
  const { user } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [copiedLink, setCopiedLink] = useState(false);
  const [revokeOpen, setRevokeOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  const {
    data: record,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['document-verification-detail', token],
    queryFn: () => fetchVerificationByToken(token),
    enabled: token.trim().length > 0,
  });

  const { data: documents = [] } = useQuery({
    queryKey: ['documents'],
    queryFn: fetchDocuments,
  });

  const matchedDocument = documents.find(
    (doc) => doc.verifyToken.toLowerCase() === token.trim().toLowerCase(),
  );

  const revokeMutation = useMutation({
    mutationFn: revokeDocument,
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
      void queryClient.invalidateQueries({ queryKey: ['document-verification-detail', token] });
      void queryClient.invalidateQueries({ queryKey: ['verify-document', token] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      setRevokeOpen(false);
      notify({
        tone: 'warning',
        title: `Dokumen ${updated.documentNumber} telah dicabut`,
        description: 'Status verifikasi dokumen kini berubah menjadi DICABUT.',
      });
    },
    onError: (err) => {
      notify({
        tone: 'danger',
        title: 'Gagal mencabut dokumen',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan sistem.',
      });
    },
  });

  const handleCopyPublicLink = async () => {
    if (!record?.verifyToken) return;
    const publicUrl = `${window.location.origin}/verify/${record.verifyToken}`;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedLink(true);
      notify({
        tone: 'info',
        title: 'Tautan verifikasi publik disalin',
        description: publicUrl,
      });
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      notify({
        tone: 'warning',
        title: 'Gagal menyalin tautan ke clipboard',
      });
    }
  };

  const handleDownload = () => {
    if (!matchedDocument) return;
    const ok = triggerStampedPdfDownload(matchedDocument);
    if (!ok) {
      notify({
        tone: 'warning',
        title: 'Salinan PDF lokal tidak tersedia',
        description: 'Berkas PDF hanya dapat diunduh ulang bila tersimpan lokal atau melalui backend.',
      });
    }
  };

  const handleOpenPreview = () => {
    if (!matchedDocument) {
      notify({
        tone: 'warning',
        title: 'Berkas dokumen tidak tersedia',
        description: 'Pratinjau PDF hanya dapat dibuka untuk dokumen yang tersimpan di penyimpanan lokal.',
      });
      return;
    }

    const url = createStampedPdfBlobUrl(matchedDocument);
    if (!url) {
      notify({
        tone: 'warning',
        title: 'Salinan PDF lokal tidak tersedia',
        description: 'Berkas PDF melebihi batas penyimpanan lokal atau belum tersedia di perangkat ini.',
      });
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    previewUrlRef.current = url;
    setPreviewUrl(url);
  };

  const handleClosePreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl(null);
  };

  const handleOpenInNewTab = () => {
    if (!previewUrl) return;
    window.open(previewUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <Card padding="none" className="overflow-hidden divide-y divide-border">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 px-5 py-5 sm:px-6">
          <div className="space-y-2.5">
            <div>
              <Link
                to="/documents"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-elevation-2 transition-colors"
              >
                <ArrowLeft size={14} weight="bold" aria-hidden="true" />
                <span>Kembali</span>
              </Link>
            </div>

            <div className="space-y-1">
              <h1 className="text-2xl font-semibold tracking-tight text-on-surface">
                Detail Verifikasi Dokumen
              </h1>
              <p className="text-sm text-on-surface-variant">
                Ringkasan sertifikat verifikasi, kode QR, sidik jari SHA-256, serta uji kecocokan berkas lokal.
              </p>
            </div>
          </div>

          {record?.found && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {matchedDocument?.localPdfBase64 && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleDownload}
                  leftIcon={<DownloadSimple size={15} weight="bold" aria-hidden="true" />}
                >
                  Unduh PDF Bercap
                </Button>
              )}

              <Button
                variant="secondary"
                size="sm"
                onClick={handleOpenPreview}
                leftIcon={<Eye size={15} weight="bold" aria-hidden="true" />}
              >
                Lihat Dokumen
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => void handleCopyPublicLink()}
                leftIcon={
                  copiedLink ? (
                    <Check size={15} weight="bold" aria-hidden="true" />
                  ) : (
                    <LinkSimple size={15} weight="regular" aria-hidden="true" />
                  )
                }
              >
                {copiedLink ? 'Tautan Tersalin' : 'Salin Tautan QR'}
              </Button>

              {user?.role === 'OWNER' &&
                matchedDocument &&
                matchedDocument.status === 'VALID' && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setRevokeOpen(true)}
                    leftIcon={<Prohibit size={15} weight="bold" aria-hidden="true" />}
                  >
                    Cabut Dokumen
                  </Button>
                )}
            </div>
          )}
        </div>

        {isLoading ? (
          <DocumentVerificationDetailSkeleton />
        ) : isError ? (
          <div className="p-6 space-y-3">
            <h2 className="text-base font-semibold text-on-surface">
              Gagal memuat detail verifikasi
            </h2>
            <p className="text-sm text-on-surface-variant">
              Terjadi kendala saat mengambil data verifikasi dokumen ini.
            </p>
            <div>
              <Button variant="secondary" onClick={() => void refetch()}>
                Muat Ulang
              </Button>
            </div>
          </div>
        ) : record ? (
          <>
            <VerificationResultCard embedded record={record} />
            <LocalHashChecker embedded expectedHash={record.found ? record.sha256 : undefined} />
          </>
        ) : null}
      </Card>

      <Modal
        open={Boolean(previewUrl && matchedDocument)}
        onClose={handleClosePreview}
        size="xl"
        title={matchedDocument?.title ?? 'Pratinjau Dokumen'}
        description={
          matchedDocument
            ? `${matchedDocument.documentNumber} · ${matchedDocument.fileName} (${matchedDocument.pageCount} halaman)`
            : undefined
        }
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={handleClosePreview}>
              Tutup
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleOpenInNewTab}
              leftIcon={<ArrowSquareOut size={15} weight="bold" aria-hidden="true" />}
            >
              Buka di Tab Baru
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleDownload}
              leftIcon={<DownloadSimple size={15} weight="bold" aria-hidden="true" />}
            >
              Unduh PDF Bercap
            </Button>
          </>
        }
      >
        {previewUrl && matchedDocument && (
          <iframe
            src={previewUrl}
            title={`Pratinjau ${matchedDocument.fileName}`}
            width={960}
            height={640}
            className="block w-full h-[68vh] min-h-[420px] rounded-xl border border-border bg-canvas-desk"
          />
        )}
      </Modal>

      <RevokeModal
        document={revokeOpen && matchedDocument ? matchedDocument : null}
        loading={revokeMutation.isPending}
        onClose={() => setRevokeOpen(false)}
        onConfirmRevoke={async (documentId, reason) => {
          await revokeMutation.mutateAsync({ documentId, reason });
        }}
      />
    </>
  );
}
