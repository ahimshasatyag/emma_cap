import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import logoSmUrl from '@/assets/logo-sm.png';
import { Card } from '@/components/ui/Card';
import { LoginForm, type LoginSubmitStage } from '../components/LoginForm';
import { useAuth } from '../hooks/useAuth';
import type { LoginPayload } from '../types/auth.types';

export function LoginPage() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitStage, setSubmitStage] = useState<LoginSubmitStage>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isMorphingRef = useRef(false);
  const navTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.title = 'Masuk Akun | EMMA CAP';
  }, []);

  useEffect(() => {
    return () => {
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isAuthenticated && user && !isMorphingRef.current) {
      const target = user.role === 'OWNER' ? '/' : '/documents';
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleLogin = async (payload: LoginPayload) => {
    setErrorMessage(null);
    isMorphingRef.current = true;
    setSubmitStage('submitting');

    try {
      const signedUser = await login(payload);
      const fromState = location.state as { from?: string } | null;
      const fallback = signedUser.role === 'OWNER' ? '/' : '/documents';
      const destination =
        fromState?.from && !(signedUser.role === 'OPERATOR' && fromState.from === '/')
          ? fromState.from
          : fallback;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!prefersReducedMotion) {
        await new Promise<void>((resolve) => {
          navTimerRef.current = window.setTimeout(resolve, 240);
        });
      }

      setSubmitStage('success');
      navTimerRef.current = window.setTimeout(
        () => {
          navigate(destination, { replace: true });
        },
        prefersReducedMotion ? 160 : 620,
      );
    } catch (err) {
      isMorphingRef.current = false;
      setSubmitStage('idle');
      setErrorMessage(err instanceof Error ? err.message : 'Gagal masuk ke sistem.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-black/10 dark:ring-white/15">
              <img
                src={logoSmUrl}
                alt="Logo EM Mesinindo"
                width={64}
                height={64}
                fetchPriority="high"
                className="h-15 w-15 object-contain"
              />
            </div>

            <div className="space-y-1">
              <h1 className="text-2xl font-semibold tracking-tight text-on-background">
                EMMA APPS CAP
              </h1>
            </div>
          </div>

          <Card padding="lg" className="rounded-2xl shadow-sm">
            <LoginForm
              onSubmit={handleLogin}
              submitStage={submitStage}
              serverError={errorMessage}
            />
          </Card>
        </div>
      </main>
    </div>
  );
}
