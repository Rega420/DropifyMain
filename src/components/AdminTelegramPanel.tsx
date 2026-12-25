import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCircle2, RefreshCw, Send, ShieldAlert } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface TelegramStatusResponse {
  enabled: boolean;
  notifyAuth: boolean;
  notifyFinance: boolean;
  notifyTasks: boolean;
  notifyAccount: boolean;
  notifyAdmin: boolean;
  configured: boolean;
  hasToken: boolean;
  hasChatId: boolean;
  chatIdMasked: string;
  sentCount: number;
  failedCount: number;
  lastSentAt: string | null;
  lastError: string | null;
}

interface AdminTelegramPanelProps {
  onNotify: (msg: string) => void;
}

const EVENT_TOGGLES: Array<{
  key: 'notifyAuth' | 'notifyFinance' | 'notifyTasks' | 'notifyAccount' | 'notifyAdmin';
  title: string;
  description: string;
}> = [
  {
    key: 'notifyAuth',
    title: 'Sign Ups, Logins & Logouts',
    description: 'New member registrations (with invite codes), logins, logouts, and blocked login attempts.',
  },
  {
    key: 'notifyFinance',
    title: 'Deposits, Withdrawals & Payouts',
    description: 'Deposit & withdrawal submissions, payment approval requests, approve/reject decisions, and balance edits.',
  },
  {
    key: 'notifyTasks',
    title: 'Tasks & Store Orders',
    description: 'VIP task/order completions with commission details and Essentials Store orders with delivery info.',
  },
  {
    key: 'notifyAccount',
    title: 'Profile, Wallet & PIN Changes',
    description: 'Display name changes, withdrawal wallet saves, wallet unlock requests, and PIN updates (never sends PINs).',
  },
  {
    key: 'notifyAdmin',
    title: 'Admin Actions & Security',
    description: 'Admin unlocks, failed passcode attempts, invite codes, bans, announcements, notices, and site updates.',
  },
];

export function AdminTelegramPanel({ onNotify }: AdminTelegramPanelProps) {
  const [status, setStatus] = useState<TelegramStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<TelegramStatusResponse>('/api/admin/telegram', {
        auth: 'admin',
      });
      setStatus(data);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to load Telegram status.');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleToggle = async (
    key: 'enabled' | 'notifyAuth' | 'notifyFinance' | 'notifyTasks' | 'notifyAccount' | 'notifyAdmin'
  ) => {
    if (!status || savingKey) return;
    const nextValue = !status[key];
    setSavingKey(key);
    try {
      const updated = await apiFetch<TelegramStatusResponse>('/api/admin/telegram', {
        method: 'PATCH',
        auth: 'admin',
        body: { [key]: nextValue },
      });
      setStatus(updated);
      onNotify('Telegram alert preference saved.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save preference.');
    } finally {
      setSavingKey(null);
    }
  };

  const handleSendTest = async () => {
    if (testing) return;
    setTesting(true);
    setTestResult(null);
    try {
      const res = await apiFetch<{ ok: boolean; status: TelegramStatusResponse }>(
        '/api/admin/telegram/test',
        {
          method: 'POST',
          auth: 'admin',
        }
      );
      setStatus(res.status);
      setTestResult({
        ok: true,
        message: 'Test alert delivered! Check your Telegram bot chat now.',
      });
      onNotify('Telegram test alert sent!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to send test alert.';
      setTestResult({ ok: false, message: msg });
      onNotify(msg);
      void loadStatus();
    } finally {
      setTesting(false);
    }
  };

  if (loading && !status) {
    return (
      <div className="rounded-2xl border border-[#ebf2f2] bg-[#f8fbfb] p-6 text-center text-xs text-[#6c8a8f]">
        Loading Telegram alert settings…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Status Banner */}
      <div
        className={`rounded-2xl p-5 border ${
          status?.configured
            ? 'bg-[#07262b] border-[#1f535b] text-white'
            : 'bg-[#fffbeb] border-[#fde68a] text-[#78350f]'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                status?.configured
                  ? 'bg-[#14b8a6]/20 text-[#5de6d3]'
                  : 'bg-[#fef3c7] text-[#b45309]'
              }`}
            >
              {status?.configured ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <ShieldAlert className="h-5 w-5" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-extrabold">
                {status?.configured
                  ? 'Telegram Bot Connected'
                  : 'Bot Secrets Required in Server Settings'}
              </h3>
              <p
                className={`text-xs mt-1 leading-relaxed ${
                  status?.configured ? 'text-[#97bec3]' : 'text-[#92400e]'
                }`}
              >
                {status?.configured
                  ? `Real-time alerts are ready for Chat ID ${status.chatIdMasked}.`
                  : 'Add TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID inside AI Studio Settings → Secrets to start receiving instant alerts. Secrets stay strictly on the server.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadStatus()}
              disabled={loading}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold cursor-pointer border ${
                status?.configured
                  ? 'border-[#1f535b] bg-[#0b3036] text-[#c7dfe2] hover:bg-[#13464f]'
                  : 'border-[#fcd34d] bg-white text-[#92400e] hover:bg-[#fef3c7]'
              }`}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => void handleSendTest()}
              disabled={testing || !status?.configured}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white btn-teal-primary disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {testing ? 'Sending…' : 'Send Test Alert'}
            </button>
          </div>
        </div>

        {/* Secret Presence Checks (No actual values shown) */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
          <div
            className={`rounded-xl px-3 py-2 border ${
              status?.configured
                ? 'bg-[#0b3036] border-[#1f535b]'
                : 'bg-white/80 border-[#fde68a]'
            }`}
          >
            <p className="opacity-75">Bot Token</p>
            <p className="font-bold mt-0.5">{status?.hasToken ? 'Set in Secrets' : 'Missing'}</p>
          </div>
          <div
            className={`rounded-xl px-3 py-2 border ${
              status?.configured
                ? 'bg-[#0b3036] border-[#1f535b]'
                : 'bg-white/80 border-[#fde68a]'
            }`}
          >
            <p className="opacity-75">Chat ID</p>
            <p className="font-bold mt-0.5">
              {status?.hasChatId ? status.chatIdMasked : 'Missing'}
            </p>
          </div>
          <div
            className={`rounded-xl px-3 py-2 border ${
              status?.configured
                ? 'bg-[#0b3036] border-[#1f535b]'
                : 'bg-white/80 border-[#fde68a]'
            }`}
          >
            <p className="opacity-75">Sent This Session</p>
            <p className="font-bold mt-0.5 font-mono">{status?.sentCount ?? 0}</p>
          </div>
          <div
            className={`rounded-xl px-3 py-2 border ${
              status?.configured
                ? 'bg-[#0b3036] border-[#1f535b]'
                : 'bg-white/80 border-[#fde68a]'
            }`}
          >
            <p className="opacity-75">Failed This Session</p>
            <p className="font-bold mt-0.5 font-mono">{status?.failedCount ?? 0}</p>
          </div>
        </div>

        {testResult && (
          <div
            className={`mt-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
              testResult.ok
                ? 'bg-[#10b981]/20 text-[#a7f3d0] border border-[#10b981]/30'
                : 'bg-[#be123c]/15 text-[#9f1239] border border-[#fda4af]'
            }`}
          >
            {testResult.message}
          </div>
        )}
        {status?.lastError && !testResult && (
          <p className="mt-3 text-[11px] font-medium opacity-85">
            Last delivery error: {status.lastError}
          </p>
        )}
      </div>

      {/* Master Switch & Per-Event Toggles */}
      {status && (
        <div className="rounded-2xl border border-[#ebf2f2] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#eef4f4]">
            <div className="flex items-center gap-2.5">
              <Bell className="h-4 w-4 text-[#0f766e]" />
              <div>
                <h4 className="text-sm font-extrabold text-[#08333a]">Real-Time Alert Delivery</h4>
                <p className="text-[11px] text-[#6c8a8f]">
                  Saved in PostgreSQL and applied immediately to all live events.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleToggle('enabled')}
              disabled={savingKey === 'enabled'}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                status.enabled
                  ? 'bg-[#0f766e] text-white hover:bg-[#0d625c]'
                  : 'bg-[#e2e8f0] text-[#475569] hover:bg-[#cbd5e1]'
              }`}
            >
              {status.enabled ? 'Alerts ON' : 'Alerts OFF'}
            </button>
          </div>

          <div className="space-y-2">
            {EVENT_TOGGLES.map((item) => {
              const active = status[item.key];
              return (
                <div
                  key={item.key}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                    status.enabled ? 'border-[#ebf2f2] bg-[#f8fbfb]' : 'border-[#eef4f4] bg-[#f8fafc] opacity-60'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#08333a]">{item.title}</p>
                    <p className="text-[11px] text-[#6c8a8f] mt-0.5 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggle(item.key)}
                    disabled={!status.enabled || savingKey === item.key}
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-[11px] font-bold cursor-pointer disabled:cursor-not-allowed ${
                      active
                        ? 'bg-[#ccfbf1] text-[#0f766e] border border-[#99f6e4]'
                        : 'bg-white text-[#64748b] border border-[#cbd5e1]'
                    }`}
                  >
                    {active ? 'Enabled' : 'Muted'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Setup Steps */}
      <div className="rounded-2xl border border-[#ebf2f2] bg-[#f8fbfb] p-5 space-y-2.5">
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#08333a]">
          3-Step Bot Setup
        </h4>
        <ol className="space-y-2 text-xs text-[#4e6f74] leading-relaxed list-decimal list-inside">
          <li>
            Open <strong className="text-[#08333a]">@BotFather</strong> in Telegram, send{' '}
            <code className="px-1.5 py-0.5 rounded bg-white border border-[#dbe8e8] text-[#08333a]">
              /newbot
            </code>
            , copy your Bot Token, and press <strong className="text-[#08333a]">Start</strong> on your
            new bot (or add it as an Admin to your private group/channel).
          </li>
          <li>
            Get your numeric Chat ID using{' '}
            <strong className="text-[#08333a]">@userinfobot</strong> (for private chats) or the
            group/channel ID (starts with <code className="text-[#08333a]">-100</code>).
          </li>
          <li>
            In AI Studio, open <strong className="text-[#08333a]">Settings → Secrets</strong> and add{' '}
            <code className="px-1.5 py-0.5 rounded bg-white border border-[#dbe8e8] text-[#08333a]">
              TELEGRAM_BOT_TOKEN
            </code>{' '}
            and{' '}
            <code className="px-1.5 py-0.5 rounded bg-white border border-[#dbe8e8] text-[#08333a]">
              TELEGRAM_CHAT_ID
            </code>
            , then return here and click <strong className="text-[#08333a]">Send Test Alert</strong>.
          </li>
        </ol>
      </div>
    </div>
  );
}
