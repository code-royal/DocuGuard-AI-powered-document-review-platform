import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import { DocuGuardLogo } from './DocuGuardLogo';
import { signInWithGoogle } from '../firebase';

export interface AuthSuccessPayload {
  uid: string;
  fullName: string;
  email: string;
  photoUrl?: string;
  provider: 'google' | 'email';
  sessionToken?: string;
}

interface AuthPageProps {
  initialMode?: 'login' | 'register';
  defaultEmail?: string;
  redirectNotice?: string | null;
  onSuccess: (payload: AuthSuccessPayload) => void;
  onBackToLanding: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode = 'login',
  defaultEmail = '',
  redirectNotice = null,
  onSuccess,
  onBackToLanding,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [notice, setNotice] = useState<string | null>(redirectNotice);
  const [error, setError] = useState<string | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isEmailLoading, setIsEmailLoading] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    setNotice(redirectNotice);
  }, [redirectNotice]);

  const handleGoogleContinue = async () => {
    if (isGoogleLoading || isEmailLoading) return;
    setError(null);
    setNotice(null);
    setIsGoogleLoading(true);
    try {
      const fbUser = await signInWithGoogle();
      const resolvedEmail = fbUser.email || '';
      const resolvedName =
        fbUser.displayName?.trim() ||
        (resolvedEmail ? resolvedEmail.split('@')[0] : 'DocuGuard User');

      onSuccess({
        uid: fbUser.uid,
        fullName: resolvedName,
        email: resolvedEmail,
        photoUrl: fbUser.photoURL ?? undefined,
        provider: 'google',
      });
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Google sign-in was cancelled. Please select your Gmail account to continue.');
      } else if (code === 'auth/popup-blocked') {
        setError('Pop-up was blocked by your browser. Please allow pop-ups and try again.');
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to complete Google sign-in. Please try again.'
        );
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isEmailLoading || isGoogleLoading) return;
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.trim().length < 6) {
      setError('Please enter a password of at least 6 characters.');
      return;
    }
    if (mode === 'register' && !fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    setIsEmailLoading(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: trimmedEmail,
          password,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }

      onSuccess({
        uid: data.user.uid,
        fullName: data.user.fullName,
        email: data.user.email,
        provider: 'email',
        sessionToken: data.token,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setIsEmailLoading(false);
    }
  };

  return (
    <div className="bg-background text-main-text font-body min-h-screen antialiased grid grid-cols-1 lg:grid-cols-12">
      {/* Left Branding Panel */}
      <aside className="lg:col-span-5 bg-surface border-b lg:border-b-0 lg:border-r border-border p-6 sm:p-8 flex flex-col justify-between gap-8">
        <div>
          <DocuGuardLogo onClick={onBackToLanding} />
        </div>

        <div className="flex flex-col gap-6 max-w-md">
          <h1 className="font-headline text-[30px] leading-[38px] tracking-[-0.45px] font-bold text-main-text text-balance">
            Make every signature an informed decision.
          </h1>
          <p className="font-body text-[14px] leading-[21px] text-secondary-text text-pretty">
            Review leases, job offers, and loan agreements with AI-assisted clause detection and plain-English risk
            summaries.
          </p>

          {/* Minimal Document & Security Illustration */}
          <div className="bg-background border border-border rounded-[16px] p-6">
            <svg
              viewBox="0 0 320 180"
              className="w-full h-auto"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="Document security verification illustration"
            >
              <rect
                x="28"
                y="18"
                width="168"
                height="144"
                rx="12"
                fill="var(--dg-surface)"
                stroke="var(--dg-border)"
                strokeWidth="1.5"
              />
              <rect x="48" y="38" width="76" height="8" rx="4" fill="var(--dg-main-text)" fillOpacity="0.16" />
              <rect x="48" y="56" width="124" height="6" rx="3" fill="var(--dg-border)" />
              <rect x="48" y="70" width="112" height="6" rx="3" fill="var(--dg-border)" />
              <rect
                x="44"
                y="88"
                width="136"
                height="22"
                rx="6"
                fill="var(--dg-high-risk-bg)"
                stroke="var(--dg-high-risk)"
                strokeOpacity="0.4"
              />
              <rect x="52" y="96" width="96" height="6" rx="3" fill="var(--dg-high-risk)" fillOpacity="0.6" />
              <rect
                x="44"
                y="118"
                width="136"
                height="22"
                rx="6"
                fill="var(--dg-low-risk-bg)"
                stroke="var(--dg-low-risk)"
                strokeOpacity="0.4"
              />
              <rect x="52" y="126" width="84" height="6" rx="3" fill="var(--dg-low-risk)" fillOpacity="0.6" />
              <path
                d="M238 46L278 62V95C278 120.5 260.5 141.5 238 148C215.5 141.5 198 120.5 198 95V62L238 46Z"
                fill="var(--dg-soft-blue)"
                stroke="var(--dg-primary)"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M223 95L233 105L254 84"
                stroke="var(--dg-primary)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        <p className="font-body text-[13px] text-secondary-text">
          Understand Before You Sign. · End-to-end encrypted workspace
        </p>
      </aside>

      {/* Right Auth Form Panel */}
      <main className="lg:col-span-7 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md bg-surface border border-border rounded-[16px] p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="font-headline text-[22px] leading-[28px] tracking-[-0.22px] font-bold text-main-text">
                {mode === 'login' ? 'Sign in to DocuGuard' : 'Create your DocuGuard account'}
              </h2>
              <p className="font-body text-[13px] text-secondary-text">
                {mode === 'login'
                  ? 'Sign in with your Gmail or email account to analyse documents.'
                  : 'Create an account to save reports and analyse agreements.'}
              </p>
            </div>
          </div>

          {/* Official Google Sign-in Button */}
          <button
            type="button"
            disabled={isGoogleLoading || isEmailLoading}
            onClick={() => void handleGoogleContinue()}
            className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-[8px] bg-surface text-main-text border border-border hover:bg-surface-subtle disabled:opacity-60 transition-colors duration-150 mb-4 cursor-pointer"
          >
            {isGoogleLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
            ) : (
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
            )}
            <span className="font-label text-[14px] font-semibold">
              {isGoogleLoading ? 'Opening Google Sign-In...' : 'Continue with Google'}
            </span>
          </button>

          <div className="relative flex items-center justify-center my-4">
            <div className="w-full border-t border-border" />
            <span className="px-3 bg-surface font-body text-[13px] text-secondary-text shrink-0">
              or continue with email
            </span>
            <div className="w-full border-t border-border" />
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 px-3 py-2 rounded-[8px] bg-high-risk-bg border border-high-risk/30 text-on-high-risk font-body text-[13px]"
            >
              {error}
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="mb-4 px-3 py-2 rounded-[8px] bg-soft-blue border border-primary/20 text-on-soft-blue font-body text-[13px]"
            >
              {notice}
            </div>
          )}

          <form className="flex flex-col gap-4" onSubmit={(e) => void handleSubmit(e)}>
            {mode === 'register' && (
              <label className="flex flex-col gap-1 w-full">
                <span className="font-label text-[13px] font-medium text-main-text">Full name</span>
                <div className="relative flex items-center">
                  <span aria-hidden="true" className="absolute left-3 text-secondary-text pointer-events-none">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-[8px] border border-border bg-surface pl-9 pr-3 py-2.5 font-body text-[14px] text-main-text placeholder:text-secondary-text/70 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-150"
                  />
                </div>
              </label>
            )}

            <label className="flex flex-col gap-1 w-full">
              <span className="font-label text-[13px] font-medium text-main-text">Email address</span>
              <div className="relative flex items-center">
                <span aria-hidden="true" className="absolute left-3 text-secondary-text pointer-events-none">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  inputMode="email"
                  className="w-full rounded-[8px] border border-border bg-surface pl-9 pr-3 py-2.5 font-body text-[14px] text-main-text placeholder:text-secondary-text/70 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-150"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1 w-full">
              <span className="font-label text-[13px] font-medium text-main-text">Password</span>
              <div className="relative flex items-center">
                <span aria-hidden="true" className="absolute left-3 text-secondary-text pointer-events-none">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="w-full rounded-[8px] border border-border bg-surface pl-9 pr-10 py-2.5 font-body text-[14px] text-main-text placeholder:text-secondary-text/70 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-150"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 text-secondary-text hover:text-main-text cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary"
                />
                <span className="font-body text-[13px] text-secondary-text">Remember me</span>
              </label>
              <button
                type="button"
                onClick={() =>
                  setNotice(
                    `If you signed up with Google, use "Continue with Google" to access your Gmail account.`
                  )
                }
                className="font-label text-[13px] font-medium text-primary hover:text-primary-dark cursor-pointer"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={isEmailLoading || isGoogleLoading}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-[8px] bg-primary text-on-primary hover:bg-primary-dark disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-150 font-label text-[14px] font-semibold cursor-pointer"
            >
              {isEmailLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {mode === 'login'
                  ? isEmailLoading
                    ? 'Signing In...'
                    : 'Sign In'
                  : isEmailLoading
                  ? 'Creating Account...'
                  : 'Create Account'}
              </span>
            </button>
          </form>

          <p className="mt-6 pt-4 border-t border-border text-center font-body text-[13px] text-secondary-text">
            {mode === 'login' ? 'New to DocuGuard? ' : 'Already have an account? '}
            <button
              type="button"
              onClick={() => {
                setMode((m) => (m === 'login' ? 'register' : 'login'));
                setError(null);
                setNotice(null);
              }}
              className="font-label text-[13px] font-medium text-primary hover:text-primary-dark cursor-pointer"
            >
              {mode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
};
