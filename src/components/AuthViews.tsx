import { FormEvent, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { TranslationStrings } from '../data/translations';
import { CaptchaWidget, generateCaptchaCode } from './IconsAndVisuals';

function normalizeDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6))
    .replace(/[０-９]/g, (d) => String(d.charCodeAt(0) - 0xff10))
    .replace(/\D/g, '')
    .slice(0, 6);
}

interface AuthViewsProps {
  t: TranslationStrings;
  onLogin: (payload: { identifier: string; password: string }) => Promise<string | null>;
  onRegister: (payload: {
    username: string;
    email: string;
    password: string;
    inviteCode: string;
  }) => Promise<string | null>;
}

export function AuthViews({ t, onLogin, onRegister }: AuthViewsProps) {
  const initialUrlCode = (() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('code') || params.get('ref') || '').trim().toUpperCase();
    } catch {
      return '';
    }
  })();

  const [mode, setMode] = useState<'login' | 'register'>(initialUrlCode ? 'register' : 'login');
  const [loginId, setLoginId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);

  // Registration state
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regInvite, setRegInvite] = useState(initialUrlCode);
  const [captchaCode, setCaptchaCode] = useState(() => generateCaptchaCode());
  const [captchaInput, setCaptchaInput] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [showRegPw, setShowRegPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRefreshCaptcha = () => {
    setCaptchaCode(generateCaptchaCode());
    setCaptchaInput('');
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = loginId.trim();
    if (!trimmed || !loginPassword) {
      setError('Please enter your email (or username) and password.');
      return;
    }
    setSubmitting(true);
    try {
      const errMsg = await onLogin({ identifier: trimmed, password: loginPassword });
      if (errMsg) setError(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const username = regUsername.trim();
    const email = regEmail.trim().toLowerCase();
    const inviteCode = regInvite.trim().toUpperCase();

    if (username.length < 3) {
      setError('Username must be at least 3 characters.');
      return;
    }
    if (!/^[a-zA-Z0-9._-]+$/.test(username)) {
      setError('Username can only contain letters, numbers, dots, underscores, or hyphens.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!inviteCode) {
      setError('An invitation code is required to register.');
      return;
    }
    const enteredCaptcha = normalizeDigits(captchaInput);
    if (enteredCaptcha !== normalizeDigits(captchaCode)) {
      setError('Verification code does not match. Please double-check all 6 digits and try again.');
      return;
    }
    if (!agreed) {
      setError('Please agree to the workspace terms to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const errMsg = await onRegister({
        username,
        email,
        password: regPassword,
        inviteCode,
      });
      if (errMsg) {
        setError(errMsg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (mode === 'register') {
    return (
      <div className="mx-auto w-full max-w-[520px] px-4 py-8 sm:py-12">
        <div className="text-center mb-7">
          <p className="text-sm font-medium text-[#5c7c81]">{t.helloWelcome}</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#08333a] mt-1">
            {t.registration}
          </h1>
        </div>

        <form
          onSubmit={handleRegisterSubmit}
          className="rounded-3xl bg-white p-6 sm:p-8 border border-[#dbe8e8] card-shadow space-y-4"
        >
          {error && (
            <div className="rounded-xl bg-[#fff1f2] border border-[#fecdd3] px-3.5 py-2.5 text-sm text-[#be123c]">
              {error}
            </div>
          )}

          {/* Username */}
          <label className="relative flex items-center rounded-xl border border-[#dbe8e8] bg-white px-3.5 h-12 focus-within:border-[#0f766e] transition-colors">
            <User className="h-4.5 w-4.5 text-[#6c8a8f] shrink-0 mr-3" />
            <input
              type="text"
              value={regUsername}
              onChange={(e) => setRegUsername(e.target.value)}
              placeholder={t.username}
              className="w-full bg-transparent text-sm text-[#08333a] placeholder:text-[#8fa8ac] focus:outline-none"
            />
          </label>

          {/* Password */}
          <label className="relative flex items-center rounded-xl border border-[#dbe8e8] bg-white px-3.5 h-12 focus-within:border-[#0f766e] transition-colors">
            <Lock className="h-4.5 w-4.5 text-[#6c8a8f] shrink-0 mr-3" />
            <input
              type={showRegPw ? 'text' : 'password'}
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              placeholder={t.password}
              className="w-full bg-transparent text-sm text-[#08333a] placeholder:text-[#8fa8ac] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowRegPw((v) => !v)}
              className="text-[#6c8a8f] hover:text-[#08333a] p-1 cursor-pointer"
              aria-label="Toggle password visibility"
            >
              {showRegPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </label>

          {/* Confirm Password */}
          <label className="relative flex items-center rounded-xl border border-[#dbe8e8] bg-white px-3.5 h-12 focus-within:border-[#0f766e] transition-colors">
            <Lock className="h-4.5 w-4.5 text-[#6c8a8f] shrink-0 mr-3" />
            <input
              type={showConfirmPw ? 'text' : 'password'}
              value={regConfirmPassword}
              onChange={(e) => setRegConfirmPassword(e.target.value)}
              placeholder={t.confirmPassword}
              className="w-full bg-transparent text-sm text-[#08333a] placeholder:text-[#8fa8ac] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPw((v) => !v)}
              className="text-[#6c8a8f] hover:text-[#08333a] p-1 cursor-pointer"
              aria-label="Toggle confirm password visibility"
            >
              {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </label>

          {/* Email */}
          <label className="relative flex items-center rounded-xl border border-[#dbe8e8] bg-white px-3.5 h-12 focus-within:border-[#0f766e] transition-colors">
            <Mail className="h-4.5 w-4.5 text-[#6c8a8f] shrink-0 mr-3" />
            <input
              type="email"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              placeholder={t.email}
              className="w-full bg-transparent text-sm text-[#08333a] placeholder:text-[#8fa8ac] focus:outline-none"
            />
          </label>

          {/* Invitation code */}
          <label className="relative flex items-center rounded-xl border border-[#dbe8e8] bg-white px-3.5 h-12 focus-within:border-[#0f766e] transition-colors">
            <KeyRound className="h-4.5 w-4.5 text-[#6c8a8f] shrink-0 mr-3" />
            <input
              type="text"
              value={regInvite}
              onChange={(e) => setRegInvite(e.target.value)}
              placeholder={t.invitationCode}
              className="w-full bg-transparent text-sm font-mono text-[#08333a] placeholder:font-sans placeholder:text-[#8fa8ac] focus:outline-none"
            />
          </label>

          {/* Captcha Row */}
          <div className="flex flex-col sm:flex-row gap-3">
            <CaptchaWidget code={captchaCode} onRefresh={handleRefreshCaptcha} />
            <label className="relative flex flex-1 items-center rounded-xl border border-[#dbe8e8] bg-white px-3.5 h-12 focus-within:border-[#0f766e] transition-colors">
              <ShieldCheck className="h-4.5 w-4.5 text-[#6c8a8f] shrink-0 mr-2.5" />
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={captchaInput}
                onChange={(e) => setCaptchaInput(normalizeDigits(e.target.value))}
                placeholder={t.captchaPlaceholder}
                className="w-full bg-transparent text-sm font-mono tracking-wider text-[#08333a] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#8fa8ac] focus:outline-none"
              />
            </label>
          </div>
          <p className="text-[11px] text-[#6c8a8f] -mt-2">{t.captchaHint}</p>

          {/* Service agreement */}
          <button
            type="button"
            onClick={() => setAgreed((v) => !v)}
            className="flex items-center gap-2.5 text-left text-sm text-[#4e6f74] hover:text-[#08333a] py-1 cursor-pointer"
          >
            {agreed ? (
              <CheckCircle2 className="h-5 w-5 text-[#0f766e] shrink-0" />
            ) : (
              <Circle className="h-5 w-5 text-[#9eb5b9] shrink-0" />
            )}
            <span>{t.serviceAgreement}</span>
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-xl btn-teal-primary text-white text-sm font-semibold cursor-pointer shadow-sm disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : t.registration}
          </button>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode('login');
              }}
              className="text-sm font-medium text-[#0f766e] hover:text-[#08333a] cursor-pointer"
            >
              {t.haveAccount}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[960px] px-4 py-8 sm:py-12">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#5c7c81] uppercase mb-3">
          {t.helloWelcomeBack}
        </p>
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.05] text-[#08333a]">
          {t.heroTitleLine1}
          <span className="block text-[#0d8580] mt-1">{t.heroTitleLine2}</span>
        </h1>
        <p className="text-base sm:text-lg text-[#557479] mt-5 max-w-xl mx-auto leading-relaxed">
          {t.heroSubtitle}
        </p>

        <div className="flex items-center justify-center gap-10 mt-8">
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0b686a] tabular-nums">
              24/7
            </div>
            <div className="text-xs font-medium text-[#6c8a8f] mt-1">{t.workspaceAccess}</div>
          </div>
          <div className="h-8 w-px bg-[#dbe8e8]" aria-hidden="true" />
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0b686a] tabular-nums">
              3
            </div>
            <div className="text-xs font-medium text-[#6c8a8f] mt-1">{t.rewardTiers}</div>
          </div>
        </div>
      </div>

      {/* Secure Access Login Card */}
      <div className="mx-auto max-w-[520px] rounded-3xl bg-white p-6 sm:p-8 border border-[#dbe8e8] card-shadow">
        <p className="text-[11px] font-bold tracking-[0.18em] text-[#0d8580] uppercase">
          {t.secureAccess}
        </p>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#08333a] mt-1.5">
          {t.helloWelcomeBack}
        </h2>
        <p className="text-sm text-[#5c7c81] mt-1">Sign in with your registered email and password.</p>

        <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-xl bg-[#fff1f2] border border-[#fecdd3] px-3.5 py-2.5 text-sm text-[#be123c]">
              {error}
            </div>
          )}

          <label className="relative flex items-center rounded-xl border border-[#dbe8e8] bg-white px-3.5 h-12 focus-within:border-[#0f766e] transition-colors">
            <User className="h-4.5 w-4.5 text-[#6c8a8f] shrink-0 mr-3" />
            <input
              type="text"
              autoComplete="username"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              placeholder={`${t.email} / ${t.username}`}
              className="w-full bg-transparent text-sm text-[#08333a] placeholder:text-[#8fa8ac] focus:outline-none"
            />
          </label>

          <label className="relative flex items-center rounded-xl border border-[#dbe8e8] bg-white px-3.5 h-12 focus-within:border-[#0f766e] transition-colors">
            <Lock className="h-4.5 w-4.5 text-[#6c8a8f] shrink-0 mr-3" />
            <input
              type={showLoginPw ? 'text' : 'password'}
              autoComplete="current-password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder={t.password}
              className="w-full bg-transparent text-sm text-[#08333a] placeholder:text-[#8fa8ac] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowLoginPw((v) => !v)}
              className="text-[#6c8a8f] hover:text-[#08333a] p-1 cursor-pointer"
              aria-label="Toggle password visibility"
            >
              {showLoginPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-xl btn-teal-primary text-white text-sm font-semibold cursor-pointer shadow-sm disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : t.signIn}
          </button>
        </form>

        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-4 border-t border-[#e8f0f0]">
          <div className="text-center sm:text-left leading-snug">
            <div className="text-xs font-semibold text-[#08333a]">New Member?</div>
            <div className="text-[11px] font-medium text-[#6c8a8f] mt-0.5">
              Ask Admin For Invitation Code
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setError(null);
              handleRefreshCaptcha();
              setMode('register');
            }}
            className="text-sm font-semibold text-[#0b5159] hover:text-[#0d9488] cursor-pointer whitespace-nowrap"
          >
            {t.noAccount}
          </button>
        </div>
      </div>
    </div>
  );
}
