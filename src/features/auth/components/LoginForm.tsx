import { useState, type FormEvent } from 'react';
import { EnvelopeSimple, Eye, EyeSlash, LockSimple } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { hasRemoteApi } from '@/lib/apiClient';
import type { LoginPayload } from '../types/auth.types';

export interface LoginFormProps {
  onSubmit: (payload: LoginPayload) => Promise<void>;
  isSubmitting: boolean;
  serverError: string | null;
}

export function LoginForm({ onSubmit, isSubmitting, serverError }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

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
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-on-surface-variant hover:bg-elevation-2 hover:text-on-surface"
          >
            {showPassword ? (
              <EyeSlash size={16} weight="regular" aria-hidden="true" />
            ) : (
              <Eye size={16} weight="regular" aria-hidden="true" />
            )}
          </button>
        }
      />

      <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
        Masuk
      </Button>

      {!hasRemoteApi() && (
        <div className="pt-3 border-t border-border space-y-2">
          <p className="text-xs font-medium text-on-surface-variant">
            Akses cepat pengujian lokal:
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
