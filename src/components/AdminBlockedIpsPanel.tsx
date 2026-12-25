import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert, ShieldCheck, Unlock } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface BlockedIpRecord {
  ip: string;
  failedAttempts: number;
  blocked: boolean;
  blockedAt: string | null;
  lastAttemptAt: string;
  deviceModel: string | null;
  browserOs: string | null;
}

interface BlockedIpsResponse {
  maxAttempts: number;
  items: BlockedIpRecord[];
}

function formatWhen(iso: string | null): string {
  if (!iso) return '—';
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

export function AdminBlockedIpsPanel({ onNotify }: { onNotify: (msg: string) => void }) {
  const [loading, setLoading] = useState(true);
  const [busyIp, setBusyIp] = useState<string | null>(null);
  const [maxAttempts, setMaxAttempts] = useState(5);
  const [items, setItems] = useState<BlockedIpRecord[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<BlockedIpsResponse>('/api/admin/blocked-ips', {
        auth: 'admin',
      });
      setMaxAttempts(res.maxAttempts || 5);
      setItems(res.items ?? []);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to load blocked IP list.');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleUnblock = async (ip: string) => {
    setBusyIp(ip);
    try {
      await apiFetch<{ ok: boolean }>('/api/admin/blocked-ips/unblock', {
        method: 'POST',
        auth: 'admin',
        body: { ip },
      });
      setItems((prev) => prev.filter((row) => row.ip !== ip));
      onNotify(`Unblocked IP ${ip} and reset failed attempts.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to unblock IP.');
    } finally {
      setBusyIp(null);
    }
  };

  const blockedCount = items.filter((r) => r.blocked).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-[#08333a]">Admin IP Protection &amp; Blocklist</h3>
          <p className="text-xs text-[#6c8a8f]">
            Any IP with {maxAttempts} consecutive wrong admin passcode attempts is permanently blocked until you unblock it here or from Telegram.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#dbe8e8] bg-white text-xs font-bold text-[#0b5159] hover:border-[#0f766e] cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-[#dbe8e8] bg-[#f8fbfb] p-3.5">
          <p className="text-[11px] font-semibold text-[#6c8a8f]">Lockout Limit</p>
          <p className="text-lg font-extrabold text-[#08333a] tabular-nums mt-0.5">
            {maxAttempts} Attempts
          </p>
        </div>
        <div className="rounded-2xl border border-[#fecdd3] bg-[#fff1f2] p-3.5">
          <p className="text-[11px] font-semibold text-[#be123c]">Blocked IPs</p>
          <p className="text-lg font-extrabold text-[#9f1239] tabular-nums mt-0.5">
            {blockedCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#cde7e3] bg-[#edf8f6] p-3.5 col-span-2 sm:col-span-1">
          <p className="text-[11px] font-semibold text-[#0b5159]">Tracked IPs</p>
          <p className="text-lg font-extrabold text-[#0b5159] tabular-nums mt-0.5">
            {items.length}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#dbe8e8] bg-white p-8 text-center text-xs text-[#6c8a8f]">
          Loading IP security records...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#cde7e3] bg-[#f4fbfa] p-8 text-center space-y-2">
          <ShieldCheck className="h-8 w-8 text-[#0f766e] mx-auto" />
          <p className="text-sm font-bold text-[#08333a]">All Clear</p>
          <p className="text-xs text-[#6c8a8f]">
            No blocked IPs or failed admin passcode attempts recorded.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((row) => (
            <div
              key={row.ip}
              className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                row.blocked
                  ? 'border-[#fecdd3] bg-[#fff1f2]'
                  : 'border-[#fde68a] bg-[#fffbeb]'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    row.blocked
                      ? 'bg-[#ffe4e6] text-[#be123c]'
                      : 'bg-[#fef3c7] text-[#b45309]'
                  }`}
                >
                  <ShieldAlert className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-extrabold text-[#08333a]">
                      {row.ip}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md ${
                        row.blocked
                          ? 'bg-[#be123c] text-white'
                          : 'bg-[#d97706] text-white'
                      }`}
                    >
                      {row.blocked ? 'Blocked' : `${row.failedAttempts}/${maxAttempts} Failed`}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#4e6f74] mt-1">
                    {row.blocked
                      ? `Blocked ${formatWhen(row.blockedAt)}`
                      : `Last attempt ${formatWhen(row.lastAttemptAt)}`}
                    {row.deviceModel ? ` · ${row.deviceModel}` : ''}
                    {row.browserOs ? ` (${row.browserOs})` : ''}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={busyIp === row.ip}
                onClick={() => void handleUnblock(row.ip)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#0b5159] text-white text-xs font-bold hover:bg-[#08333a] cursor-pointer disabled:opacity-50"
              >
                <Unlock className="h-3.5 w-3.5" />
                {busyIp === row.ip
                  ? 'Unblocking...'
                  : row.blocked
                    ? 'Unblock IP'
                    : 'Reset Attempts'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
