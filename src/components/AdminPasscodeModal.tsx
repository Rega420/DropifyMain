import { FormEvent, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ApiError, apiFetch, setAdminToken } from '../lib/api';

interface AdminStatusResponse {
  configured: boolean;
  source: 'env' | 'db' | 'unclaimed';
  ip: string;
  failedAttempts: number;
  maxAttempts: number;
  remainingAttempts: number;
  blocked: boolean;
  blockedAt: string | null;
}

interface AdminAuthResponse {
  token: string;
}

interface AttemptMeta {
  ip: string;
  failedAttempts: number;
  maxAttempts: number;
  remainingAttempts: number;
  blocked: boolean;
  blockedAt: string | null;
}

function parseAttemptMeta(data: unknown, fallback: AttemptMeta): AttemptMeta {
  if (!data || typeof data !== 'object') return fallback;
  const obj = data as Record<string, unknown>;
  const maxAttempts =
    typeof obj.maxAttempts === 'number' && obj.maxAttempts > 0
      ? obj.maxAttempts
      : fallback.maxAttempts;
  const failedAttempts =
    typeof obj.failedAttempts === 'number' && obj.failedAttempts >= 0
      ? Math.min(maxAttempts, obj.failedAttempts)
      : fallback.failedAttempts;
  const blocked =
    typeof obj.blocked === 'boolean' ? obj.blocked : failedAttempts >= maxAttempts;
  const remainingAttempts =
    typeof obj.remainingAttempts === 'number' && obj.remainingAttempts >= 0
      ? obj.remainingAttempts
      : blocked
        ? 0
        : Math.max(0, maxAttempts - failedAttempts);
  return {
    ip: typeof obj.ip === 'string' && obj.ip ? obj.ip : fallback.ip,
    failedAttempts,
    maxAttempts,
    remainingAttempts,
    blocked,
    blockedAt: typeof obj.blockedAt === 'string' ? obj.blockedAt : fallback.blockedAt,
  };
}

function formatBlockedTime(iso: string | null): string {
  if (!iso) return 'Just now';
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function AdminPasscodeModal({
  onClose,
  onUnlocked,
}: {
  onClose: () => void;
  onUnlocked: () => void;
}) {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [status, setStatus] = useState<AdminStatusResponse | null>(null);
  const [attemptMeta, setAttemptMeta] = useState<AttemptMeta>({
    ip: '',
    failedAttempts: 0,
    maxAttempts: 5,
    remainingAttempts: 5,
    blocked: false,
    blockedAt: null,
  });
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  // Popup state: shows immediately on first open AND pops back up after each failed attempt
  const [popupMode, setPopupMode] = useState<'none' | 'intro' | 'warning'>('none');

  useEffect(() => {
    let active = true;
    apiFetch<AdminStatusResponse>('/api/admin/status')
      .then((res) => {
        if (!active) return;
        setStatus(res);
        const nextMeta: AttemptMeta = {
          ip: res.ip || 'unknown',
          failedAttempts: res.failedAttempts ?? 0,
          maxAttempts: res.maxAttempts ?? 5,
          remainingAttempts: res.remainingAttempts ?? 5,
          blocked: Boolean(res.blocked),
          blockedAt: res.blockedAt ?? null,
        };
        setAttemptMeta(nextMeta);
        if (!nextMeta.blocked && res.configured) {
          setPopupMode(nextMeta.failedAttempts > 0 ? 'warning' : 'intro');
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to check admin status.');
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const isSetupMode = status !== null && !status.configured;
  const { failedAttempts, maxAttempts, remainingAttempts, blocked, ip, blockedAt } = attemptMeta;

  const severity: 'safe' | 'warn' | 'critical' =
    blocked || remainingAttempts <= 1
      ? 'critical'
      : failedAttempts >= 2
        ? 'warn'
        : 'safe';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (blocked) return;
    setError(null);
    const trimmed = passcode.trim();
    if (!trimmed) {
      setError('Please enter your admin passcode.');
      return;
    }

    if (isSetupMode) {
      if (trimmed.length < 8) {
        setError('Choose a passcode with at least 8 characters.');
        return;
      }
      if (trimmed !== confirmPasscode.trim()) {
        setError('Passcodes do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = isSetupMode ? '/api/admin/setup' : '/api/admin/unlock';
      const result = await apiFetch<AdminAuthResponse>(endpoint, {
        method: 'POST',
        body: { passcode: trimmed },
      });
      setAdminToken(result.token);
      setPasscode('');
      setConfirmPasscode('');
      onUnlocked();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Verification failed.';
      setError(msg);
      if (err instanceof ApiError) {
        const nextMeta = parseAttemptMeta(err.data, attemptMeta);
        setAttemptMeta(nextMeta);
        if (err.status === 401 || err.status === 403) {
          setPasscode('');
          setShakeKey((k) => k + 1);
          if (!nextMeta.blocked && nextMeta.failedAttempts > 0) {
            setPopupMode('warning');
          } else if (nextMeta.blocked) {
            setPopupMode('none');
          }
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#062227]/65 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-md rounded-3xl border border-[#dbe8e8] bg-white p-6 card-shadow space-y-5 overflow-hidden">
        {/* Top Accent Strip */}
        <div
          className={`absolute inset-x-0 top-0 h-1.5 ${
            severity === 'critical'
              ? 'bg-gradient-to-r from-[#be123c] via-[#e11d48] to-[#f43f5e]'
              : severity === 'warn'
                ? 'bg-gradient-to-r from-[#d97706] via-[#f59e0b] to-[#fbbf24]'
                : 'bg-gradient-to-r from-[#08333a] via-[#0f766e] to-[#14b8a6]'
          }`}
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 pt-1">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                blocked
                  ? 'bg-[#fff1f2] text-[#be123c]'
                  : 'bg-[#edf8f6] text-[#0b5159]'
              }`}
            >
              {blocked ? (
                <ShieldBan className="h-5.5 w-5.5" />
              ) : (
                <ShieldCheck className="h-5.5 w-5.5" />
              )}
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-[#08333a]">
                {blocked
                  ? 'IP Address Blocked'
                  : isSetupMode
                    ? 'First-Run Admin Setup'
                    : 'Admin Access'}
              </h2>
              <p className="text-xs text-[#6c8a8f]">
                {blocked
                  ? 'Access has been locked for security.'
                  : isSetupMode
                    ? 'Create a server-hashed passcode to protect the admin panel.'
                    : 'Enter the server-verified admin passcode to unlock controls.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin unlock modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f1f7f7] text-[#08333a] cursor-pointer hover:bg-[#e1efee]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Loading State */}
        {loadingStatus ? (
          <div className="py-10 text-center text-sm text-[#5c7c81]">Checking security status...</div>
        ) : blocked ? (
          /* FULL IP BLOCKED LOCKOUT POPUP */
          <div className="security-popup-in space-y-4">
            <div className="rounded-2xl border border-[#fecdd3] bg-[#fff1f2] p-5 text-center space-y-3">
              <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#be123c] text-white shadow-lg shadow-[#be123c]/25">
                <ShieldBan className="h-8 w-8" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-extrabold text-[#881337]">
                  Access Permanently Blocked
                </p>
                <p className="text-xs text-[#9f1239] leading-relaxed">
                  Too many incorrect admin passcode attempts were detected. This IP address is now blocked for security.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-left">
                <div className="rounded-xl bg-white/90 border border-[#fecdd3] px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#9f1239]">
                    Blocked IP
                  </p>
                  <p className="font-mono text-xs font-extrabold text-[#08333a] mt-0.5 truncate">
                    {ip || 'Detected IP'}
                  </p>
                </div>
                <div className="rounded-xl bg-white/90 border border-[#fecdd3] px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#9f1239]">
                    Attempts Used
                  </p>
                  <p className="font-mono text-xs font-extrabold text-[#be123c] mt-0.5 tabular-nums">
                    {maxAttempts} / {maxAttempts} Failed
                  </p>
                </div>
              </div>

              {/* 5 Solid Red Pips */}
              <div className="flex items-center gap-1.5 pt-1" aria-label="5 of 5 attempts used">
                {Array.from({ length: maxAttempts }).map((_, idx) => (
                  <span
                    key={idx}
                    className="h-2 flex-1 rounded-full bg-[#be123c]"
                  />
                ))}
              </div>

              <p className="text-[11px] text-[#9f1239]">
                Blocked at: <span className="font-semibold">{formatBlockedTime(blockedAt)}</span>
              </p>
            </div>

            <p className="text-center text-[11px] text-[#6c8a8f]">
              An instant security alert was sent to the administrator. Only the admin can unblock this IP.
            </p>

            <button
              type="button"
              onClick={onClose}
              className="w-full h-11 rounded-xl bg-[#08333a] text-sm font-bold text-white cursor-pointer hover:bg-[#0b5159]"
            >
              Close
            </button>
          </div>
        ) : (
          /* ACTIVE LOGIN FORM + ALWAYS-VISIBLE PROTECTION BAR */
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Persistent Security Meter (Visible from the very first login) */}
            {!isSetupMode && (
              <div
                className={`rounded-2xl border p-3.5 space-y-2.5 transition-colors ${
                  severity === 'critical'
                    ? 'border-[#fecdd3] bg-[#fff1f2]'
                    : severity === 'warn'
                      ? 'border-[#fde68a] bg-[#fffbeb]'
                      : 'border-[#cde7e3] bg-[#f4fbfa]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {severity === 'safe' ? (
                      <ShieldCheck className="h-4 w-4 text-[#0f766e] shrink-0" />
                    ) : (
                      <ShieldAlert
                        className={`h-4 w-4 shrink-0 ${
                          severity === 'critical' ? 'text-[#be123c]' : 'text-[#d97706]'
                        }`}
                      />
                    )}
                    <span
                      className={`text-xs font-extrabold truncate ${
                        severity === 'critical'
                          ? 'text-[#9f1239]'
                          : severity === 'warn'
                            ? 'text-[#92400e]'
                            : 'text-[#0b5159]'
                      }`}
                    >
                      {remainingAttempts === maxAttempts
                        ? '5-Attempt IP Protection'
                        : remainingAttempts === 1
                          ? 'Final Attempt Remaining!'
                          : `${remainingAttempts} Attempts Remaining`}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-md tabular-nums shrink-0 ${
                      severity === 'critical'
                        ? 'bg-[#be123c] text-white'
                        : severity === 'warn'
                          ? 'bg-[#d97706] text-white'
                          : 'bg-[#0b5159] text-white'
                    }`}
                  >
                    {failedAttempts}/{maxAttempts}
                  </span>
                </div>

                {/* 5 Segmented Pips */}
                <div
                  className="flex items-center gap-1.5"
                  aria-label={`${failedAttempts} of ${maxAttempts} failed attempts`}
                >
                  {Array.from({ length: maxAttempts }).map((_, idx) => {
                    const isUsed = idx < failedAttempts;
                    return (
                      <span
                        key={idx}
                        className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                          isUsed
                            ? severity === 'critical'
                              ? 'bg-[#be123c]'
                              : 'bg-[#d97706]'
                            : severity === 'safe'
                              ? 'bg-[#cce4e0]'
                              : 'bg-[#e5e7eb]'
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="text-[#4e6f74]">
                    5 wrong tries will block your IP address
                  </span>
                  {ip && (
                    <span className="font-mono font-semibold text-[#08333a] shrink-0">
                      {ip}
                    </span>
                  )}
                </div>
              </div>
            )}

            {isSetupMode && (
              <div className="rounded-xl border border-[#cde7e3] bg-[#eef7f6] px-3.5 py-2.5 text-xs text-[#0b4f56] leading-relaxed">
                No <span className="font-mono font-bold">ADMIN_PASSCODE</span> secret is currently
                set. Claim admin ownership once by setting a strong passcode below (stored as a
                salted hash in PostgreSQL).
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-[#fecdd3] bg-[#fff1f2] px-3.5 py-2.5 text-xs font-medium text-[#be123c]">
                {error}
              </div>
            )}

            <div key={shakeKey} className={`space-y-3 ${shakeKey > 0 ? 'gentle-shake' : ''}`}>
              <label className="relative flex items-center rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] px-3.5 h-12 focus-within:border-[#0f766e]">
                {isSetupMode ? (
                  <KeyRound className="h-4.5 w-4.5 text-[#6c8a8f] shrink-0 mr-3" />
                ) : (
                  <Lock className="h-4.5 w-4.5 text-[#6c8a8f] shrink-0 mr-3" />
                )}
                <input
                  type={showPass ? 'text' : 'password'}
                  autoFocus
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder={isSetupMode ? 'New admin passcode (min 8 chars)' : 'Admin passcode'}
                  className="w-full bg-transparent text-sm text-[#08333a] placeholder:text-[#8fa8ac] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Toggle passcode visibility"
                  className="p-1 text-[#6c8a8f] hover:text-[#08333a] cursor-pointer"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </label>

              {isSetupMode && (
                <label className="relative flex items-center rounded-xl border border-[#dbe8e8] bg-[#f8fbfb] px-3.5 h-12 focus-within:border-[#0f766e]">
                  <Lock className="h-4.5 w-4.5 text-[#6c8a8f] shrink-0 mr-3" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    placeholder="Confirm admin passcode"
                    className="w-full bg-transparent text-sm text-[#08333a] placeholder:text-[#8fa8ac] focus:outline-none"
                  />
                </label>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="h-11 rounded-xl border border-[#dbe8e8] bg-white text-sm font-semibold text-[#4e6f74] cursor-pointer hover:bg-[#f4f9f9]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="h-11 rounded-xl btn-teal-primary text-sm font-bold text-white cursor-pointer disabled:opacity-60"
              >
                {submitting
                  ? 'Verifying...'
                  : isSetupMode
                    ? 'Set & Unlock'
                    : 'Unlock Admin'}
              </button>
            </div>
          </form>
        )}

        {/* BEAUTIFUL SECURITY NOTICE POP-UP (Shown on First Login & After Every Wrong Attempt) */}
        {!blocked && !isSetupMode && popupMode !== 'none' && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#062227]/55 backdrop-blur-[2px] p-5">
            <div className="security-popup-in w-full rounded-2xl border border-[#dbe8e8] bg-white p-5 shadow-2xl space-y-4 text-center">
              <div
                className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-lg ${
                  popupMode === 'intro'
                    ? 'bg-gradient-to-br from-[#08333a] to-[#0f766e] shadow-[#0f766e]/30'
                    : remainingAttempts <= 1
                      ? 'bg-gradient-to-br from-[#9f1239] to-[#e11d48] shadow-[#e11d48]/30'
                      : 'bg-gradient-to-br from-[#b45309] to-[#f59e0b] shadow-[#f59e0b]/30'
                }`}
              >
                {popupMode === 'intro' ? (
                  <ShieldCheck className="h-7 w-7" />
                ) : (
                  <AlertTriangle className="h-7 w-7" />
                )}
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base font-extrabold text-[#08333a]">
                  {popupMode === 'intro'
                    ? 'Security Protection Enabled'
                    : remainingAttempts === 1
                      ? 'Last Attempt Warning!'
                      : 'Incorrect Admin Passcode'}
                </h3>
                <p className="text-xs text-[#4e6f74] leading-relaxed">
                  {popupMode === 'intro' ? (
                    <>
                      To protect your admin panel, entering a wrong passcode{' '}
                      <span className="font-extrabold text-[#08333a]">{maxAttempts} times</span>{' '}
                      will automatically block this IP address.
                    </>
                  ) : remainingAttempts === 1 ? (
                    <>
                      You have <span className="font-extrabold text-[#be123c]">1 attempt left</span>.
                      One more wrong passcode will immediately block your IP address.
                    </>
                  ) : (
                    <>
                      You have{' '}
                      <span className="font-extrabold text-[#b45309]">
                        {remainingAttempts} of {maxAttempts} attempts
                      </span>{' '}
                      remaining before this IP address is blocked.
                    </>
                  )}
                </p>
              </div>

              {/* Visual 5-Step Progress Dots */}
              <div className="rounded-xl bg-[#f4f9f9] border border-[#e2eded] p-3 space-y-2">
                <div className="flex items-center justify-center gap-2">
                  {Array.from({ length: maxAttempts }).map((_, idx) => {
                    const used = idx < failedAttempts;
                    return (
                      <div key={idx} className="flex flex-col items-center gap-1 flex-1">
                        <span
                          className={`h-2 w-full rounded-full transition-colors ${
                            used
                              ? remainingAttempts <= 1
                                ? 'bg-[#be123c]'
                                : 'bg-[#d97706]'
                              : 'bg-[#d5e5e4]'
                          }`}
                        />
                        <span
                          className={`text-[10px] font-mono font-bold tabular-nums ${
                            used
                              ? remainingAttempts <= 1
                                ? 'text-[#be123c]'
                                : 'text-[#b45309]'
                              : 'text-[#8fa8ac]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-[10px] text-[#5c7c81] pt-0.5">
                  <span>Your IP</span>
                  <span className="font-mono font-bold text-[#08333a]">{ip || 'Detected'}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPopupMode('none')}
                className={`w-full h-11 rounded-xl text-sm font-bold text-white cursor-pointer transition-opacity hover:opacity-95 ${
                  popupMode === 'intro'
                    ? 'btn-teal-primary'
                    : remainingAttempts <= 1
                      ? 'bg-[#be123c]'
                      : 'bg-[#d97706]'
                }`}
              >
                {popupMode === 'intro' ? 'I Understand, Continue' : 'Try Again'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
