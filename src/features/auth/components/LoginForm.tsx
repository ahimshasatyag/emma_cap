import { useState, type FormEvent } from 'react';
import {
  Check,
  CircleNotch,
  EnvelopeSimple,
  Eye,
  EyeSlash,
  LockSimple,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { hasRemoteApi } from '@/lib/apiClient';
import { cn } from '@/lib/cn';
import type { LoginPayload } from '../types/auth.types';

export type LoginSubmitStage = 'idle' | 'submitting' | 'success';

export interface LoginFormProps {
  onSubmit: (payload: LoginPayload) => Promise<void>;
  submitStage: LoginSubmitStage;
  serverError: string | null;
}

export function LoginForm({ onSubmit, submitStage, serverError }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const isBusy = submitStage !== 'idle';

  const validate = (): boolean => {
    const errors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errors.email = 'Alamat email wajib diisi.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Format alamat email tidak valid.';
    }

    if (!password) {
      errors.password = 'Kata sandi wajib diisi.';
    } else if (password.length < 6) {
      errors.password = 'Kata sandi minimal 6 karakter.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    await onSubmit({ email: email.trim(), password });
  };

  const applyLocalDemoAccount = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('demo1234');
    setFieldErrors({});
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {serverError && (
        <div
          role="alert"
          className="rounded-lg border border-danger bg-danger-container px-3.5 py-2.5 text-xs font-medium text-on-danger-container"
        >
          {serverError}
        </div>
      )}

      <Input
        label="Email Akun"
        type="email"
        name="email"
        autoComplete="username"
        required
        disabled={isBusy}
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
        }}
        placeholder="nama@organisasi.local"
        error={fieldErrors.email}
        leftAdornment={<EnvelopeSimple size={16} weight="regular" />}
      />

      <Input
        label="Kata Sandi"
        type={showPassword ? 'text' : 'password'}
        name="password"
        autoComplete="current-password"
        required
        disabled={isBusy}
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
        }}
        placeholder="Masukkan kata sandi akun"
        error={fieldErrors.password}
        leftAdornment={<LockSimple size={16} weight="regular" />}
        rightAdornment={
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-on-surface-variant hover:bg-elevation-2 hover:text-on-surface disabled:opacity-50"
          >
            {showPassword ? (
              <EyeSlash size={16} weight="regular" aria-hidden="true" />
            ) : (
              <Eye size={16} weight="regular" aria-hidden="true" />
            )}
          </button>
        }
      />

      <div className="flex h-11 w-full items-center justify-center">
        <button
          type="submit"
          disabled={isBusy}
          aria-busy={submitStage === 'submitting' || undefined}
          aria-live="polite"
          className={cn(
            'relative inline-flex h-11 items-center justify-center gap-2 overflow-hidden font-medium text-sm select-none',
            'transition-[width,border-radius,background-color,color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2',
            submitStage === 'idle' &&
              'w-full rounded-lg bg-primary px-5 text-on-primary hover:bg-secondary active:scale-[0.99]',
            submitStage === 'submitting' &&
              'w-11 rounded-full bg-primary px-0 text-on-primary shadow-sm',
            submitStage === 'success' &&
              'w-44 rounded-full bg-success px-5 text-on-success shadow-md',
          )}
        >
          {submitStage === 'idle' && <span className="whitespace-nowrap">Masuk</span>}
          {submitStage === 'submitting' && (
            <>
              <CircleNotch size={19} weight="bold" className="animate-spin shrink-0" aria-hidden="true" />
              <span className="sr-only">Memverifikasi akun...</span>
            </>
          )}
          {submitStage === 'success' && (
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <Check
                size={18}
                weight="bold"
                className="morph-check-pop shrink-0"
                aria-hidden="true"
              />
              <span>Berhasil Masuk</span>
            </span>
          )}
        </button>
      </div>

      {!hasRemoteApi() && (
        <div className="pt-3 border-t border-border space-y-2">
          <p className="text-xs font-medium text-on-surface-variant">
            Akses pengujian lokal:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => applyLocalDemoAccount('owner@organisasi.local')}
            >
              Isi Akun Owner
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => applyLocalDemoAccount('operator@organisasi.local')}
            >
              Isi Akun Operator
            </Button>
          </div>
          <p className="text-[11px] font-mono text-on-surface-variant">
            owner@organisasi.local / operator@organisasi.local
          </p>
        </div>
      )}
    </form>
  );
}
