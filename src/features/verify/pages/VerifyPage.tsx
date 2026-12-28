import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MagnifyingGlass } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { fetchVerificationByToken } from '../api/verifyApi';
import { VerificationResultCard } from '../components/VerificationResultCard';
import { LocalHashChecker } from '../components/LocalHashChecker';
import { VerifySkeleton } from '../skeleton/VerifySkeleton';
import type { VerificationRecord } from '../types/verify.types';

export interface VerifyPageProps {
  embedded?: boolean;
}

export function VerifyPage({ embedded = false }: VerifyPageProps) {
  const { token = '' } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [editedInput, setEditedInput] = useState<{ token: string; value: string } | null>(null);
  const [fileMatchedState, setFileMatchedState] = useState<{
    token: string;
    record: VerificationRecord | null;
  } | null>(null);

  useEffect(() => {
    if (!embedded) {
      document.title = 'Verifikasi Dokumen | EM Mesinindo';
    }
  }, [embedded]);

  const defaultInput = token === 'cek-dokumen' ? '' : token;
  const searchInput =
    editedInput && editedInput.token === token ? editedInput.value : defaultInput;

  const activeLookup = token && token !== 'cek-dokumen' ? token : '';

  const { data, isLoading } = useQuery({
    queryKey: ['verify-document', activeLookup],
    queryFn: () => fetchVerificationByToken(activeLookup),
    enabled: activeLookup.length > 0,
  });

  const fileMatchedRecord =
    fileMatchedState && fileMatchedState.token === token ? fileMatchedState.record : null;

  const activeRecord = activeLookup ? data : fileMatchedRecord;

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed) return;
    setEditedInput(null);
    setFileMatchedState(null);
    const resolvedBasePath = embedded ? '/verify-document' : '/verify';
    navigate(`${resolvedBasePath}/${encodeURIComponent(trimmed)}`);
  };

  const handleDocumentMatchedByFile = (record: VerificationRecord | null) => {
    setFileMatchedState({ token, record });
    if (record?.found && record.documentNumber && !activeLookup) {
      setEditedInput({ token, value: record.documentNumber });
    }
  };

  const content = (
    <Card padding="none" className="overflow-hidden">
      <form
        onSubmit={handleSearch}
        className="px-5 py-3 sm:px-6 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
      >
        <div className="flex-1">
          <Input
            label="Verifikasi Nomor Dokumen"
            value={searchInput}
            onChange={(event) => setEditedInput({ token, value: event.target.value })}
            placeholder="Contoh: VRF-2026-... atau DOC-..."
            leftAdornment={<MagnifyingGlass size={16} weight="regular" />}
          />
        </div>
        <Button type="submit" variant="primary" className="sm:min-w-[148px]">
          Periksa
        </Button>
      </form>

      {isLoading && <VerifySkeleton variant="result" />}

      {!isLoading && activeRecord && <VerificationResultCard embedded record={activeRecord} />}

      <LocalHashChecker
        embedded
        expectedHash={activeLookup && data?.found ? data.sha256 : undefined}
        onDocumentMatched={handleDocumentMatchedByFile}
      />
    </Card>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="min-h-screen bg-background text-on-background">
      <main className="mx-auto w-full max-w-4xl px-4 py-8 lg:px-8">
        {content}
      </main>
    </div>
  );
}
