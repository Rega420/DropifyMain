import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { telegramSettings } from '../db/schema.ts';

export type TelegramEventCategory =
  | 'auth'
  | 'finance'
  | 'tasks'
  | 'account'
  | 'admin';

export interface TelegramInlineButton {
  text: string;
  callback_data: string;
}

export interface TelegramPreferences {
  enabled: boolean;
  notifyAuth: boolean;
  notifyFinance: boolean;
  notifyTasks: boolean;
  notifyAccount: boolean;
  notifyAdmin: boolean;
}

export interface TelegramStatusSnapshot extends TelegramPreferences {
  configured: boolean;
  hasToken: boolean;
  hasChatId: boolean;
  chatIdMasked: string;
  sentCount: number;
  failedCount: number;
  lastSentAt: string | null;
  lastError: string | null;
  pollerActive: boolean;
}

const DEFAULT_PREFS: TelegramPreferences = {
  enabled: true,
  notifyAuth: true,
  notifyFinance: true,
  notifyTasks: true,
  notifyAccount: true,
  notifyAdmin: true,
};

const MAX_TELEGRAM_TEXT_LENGTH = 3900;
const REQUEST_TIMEOUT_MS = 7000;

let sentCount = 0;
let failedCount = 0;
let lastSentAt: string | null = null;
let lastError: string | null = null;
let pollerStarted = false;
let pollerActive = false;

function readBotEnv(): { token: string; chatId: string } {
  const token = String(process.env['TELEGRAM_BOT_TOKEN'] ?? '').trim();
  const chatId = String(process.env['TELEGRAM_CHAT_ID'] ?? '').trim();
  return { token, chatId };
}

function isValidToken(token: string): boolean {
  return token.length > 0 && /^\d+:[A-Za-z0-9_-]{20,}$/.test(token);
}

function isValidChatId(chatId: string): boolean {
  return /^-?\d{4,20}$/.test(chatId) || /^@[a-zA-Z0-9_]{5,32}$/.test(chatId);
}

function maskChatId(chatId: string): string {
  if (!chatId) return '';
  if (chatId.startsWith('@')) return chatId;
  if (chatId.length <= 4) return '****';
  return `${'*'.repeat(Math.min(6, chatId.length - 4))}${chatId.slice(-4)}`;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function sanitizeErrorMessage(raw: string, token: string): string {
  const cleaned = token ? raw.replaceAll(token, '[REDACTED]') : raw;
  return cleaned.slice(0, 220);
}

function formatTimestamp(): string {
  try {
    return new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  } catch {
    return new Date().toISOString();
  }
}

export function getTelegramConnectionStatus(): {
  configured: boolean;
  hasToken: boolean;
  hasChatId: boolean;
  chatIdMasked: string;
} {
  const { token, chatId } = readBotEnv();
  const hasToken = isValidToken(token);
  const hasChatId = isValidChatId(chatId);
  return {
    configured: hasToken && hasChatId,
    hasToken,
    hasChatId,
    chatIdMasked: maskChatId(chatId),
  };
}

export async function getTelegramPreferences(): Promise<TelegramPreferences> {
  try {
    const [row] = await db
      .select()
      .from(telegramSettings)
      .where(eq(telegramSettings.id, 'primary'))
      .limit(1);
    if (!row) {
      await db
        .insert(telegramSettings)
        .values({ id: 'primary', ...DEFAULT_PREFS, updatedAt: new Date() })
        .onConflictDoNothing();
      return { ...DEFAULT_PREFS };
    }
    return {
      enabled: row.enabled,
      notifyAuth: row.notifyAuth,
      notifyFinance: row.notifyFinance,
      notifyTasks: row.notifyTasks,
      notifyAccount: row.notifyAccount,
      notifyAdmin: row.notifyAdmin,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export async function getTelegramStatusSnapshot(): Promise<TelegramStatusSnapshot> {
  const prefs = await getTelegramPreferences();
  const conn = getTelegramConnectionStatus();
  return {
    ...prefs,
    ...conn,
    sentCount,
    failedCount,
    lastSentAt,
    lastError,
    pollerActive,
  };
}

function isCategoryEnabled(
  prefs: TelegramPreferences,
  category: TelegramEventCategory
): boolean {
  if (!prefs.enabled) return false;
  switch (category) {
    case 'auth':
      return prefs.notifyAuth;
    case 'finance':
      return prefs.notifyFinance;
    case 'tasks':
      return prefs.notifyTasks;
    case 'account':
      return prefs.notifyAccount;
    case 'admin':
      return prefs.notifyAdmin;
    default:
      return true;
  }
}

function categoryIcon(category: TelegramEventCategory): string {
  switch (category) {
    case 'auth':
      return '👤';
    case 'finance':
      return '💰';
    case 'tasks':
      return '📦';
    case 'account':
      return '🔐';
    case 'admin':
      return '🛡️';
    default:
      return '🔔';
  }
}

function formatFieldValueHtml(raw: string): string {
  const trimmed = raw.trim().slice(0, 500);
  // Allow only strictly validated Google Maps coordinate URLs as clickable links
  const mapMatch = /^(https:\/\/maps\.google\.com\/\?q=(-?\d+(?:\.\d{1,6})?),(-?\d+(?:\.\d{1,6})?))(?:\s+\(([^)]+)\))?$/.exec(
    trimmed
  );
  if (mapMatch) {
    const safeUrl = escapeHtml(mapMatch[1]!);
    const lat = mapMatch[2]!;
    const lng = mapMatch[3]!;
    const suffix = mapMatch[4] ? ` (${escapeHtml(mapMatch[4].slice(0, 32))})` : '';
    return `<a href="${safeUrl}">Open Map (${escapeHtml(lat)}, ${escapeHtml(lng)})</a>${suffix}`;
  }
  return escapeHtml(trimmed);
}

function formatMessageHtml(
  category: TelegramEventCategory,
  title: string,
  fields: Array<[string, string | number | boolean | null | undefined]>
): string {
  const icon = categoryIcon(category);
  const header = `${icon} <b>${escapeHtml(title)}</b>`;
  const lines = fields
    .filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== '')
    .map(([label, val]) => `<b>${escapeHtml(label)}:</b> ${formatFieldValueHtml(String(val))}`);
  const footer = `🕒 <code>${escapeHtml(formatTimestamp())}</code>`;
  const joined = [header, '', ...lines, '', footer].join('\n');
  return joined.length > MAX_TELEGRAM_TEXT_LENGTH
    ? `${joined.slice(0, MAX_TELEGRAM_TEXT_LENGTH - 3)}...`
    : joined;
}

async function telegramPost<T = Record<string, unknown>>(
  method: string,
  payload: Record<string, unknown>,
  timeoutMs = REQUEST_TIMEOUT_MS
): Promise<{ ok: boolean; result?: T; description?: string; status?: number }> {
  const { token } = readBotEnv();
  if (!isValidToken(token)) {
    return { ok: false, description: 'TELEGRAM_BOT_TOKEN is missing or invalid.' };
  }
  const endpoint = `https://api.telegram.org/bot${token}/${method}`;
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const data = (await response.json().catch(() => null)) as {
      ok?: boolean;
      result?: T;
      description?: string;
    } | null;
    if (!response.ok || !data?.ok) {
      return {
        ok: false,
        status: response.status,
        description: sanitizeErrorMessage(
          data?.description || `Telegram API returned HTTP ${response.status}`,
          token
        ),
      };
    }
    return { ok: true, result: data.result };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Unable to reach Telegram API';
    return { ok: false, description: sanitizeErrorMessage(rawMsg, token) };
  }
}

async function deliverToTelegramApi(
  htmlText: string,
  inlineKeyboard?: TelegramInlineButton[][]
): Promise<{ ok: boolean; error?: string }> {
  const { token, chatId } = readBotEnv();
  if (!token || !chatId) {
    return { ok: false, error: 'TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is not set in Secrets.' };
  }
  if (!isValidToken(token)) {
    return { ok: false, error: 'TELEGRAM_BOT_TOKEN format appears invalid.' };
  }
  if (!isValidChatId(chatId)) {
    return { ok: false, error: 'TELEGRAM_CHAT_ID must be a numeric ID or @channelusername.' };
  }

  const body: Record<string, unknown> = {
    chat_id: chatId,
    text: htmlText,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  };
  if (inlineKeyboard && inlineKeyboard.length > 0) {
    body['reply_markup'] = { inline_keyboard: inlineKeyboard };
  }

  const res = await telegramPost('sendMessage', body);
  if (!res.ok) {
    const desc = res.description || 'Telegram delivery failed';
    failedCount += 1;
    lastError = desc;
    return { ok: false, error: desc };
  }

  sentCount += 1;
  lastSentAt = new Date().toISOString();
  lastError = null;
  return { ok: true };
}

/**
 * Non-blocking real-time event dispatcher.
 * Optionally includes Telegram inline action buttons (e.g. Approve / Reject).
 */
export function notifyTelegram(
  category: TelegramEventCategory,
  title: string,
  fields: Array<[string, string | number | boolean | null | undefined]>,
  inlineKeyboard?: TelegramInlineButton[][]
): void {
  void (async () => {
    try {
      const conn = getTelegramConnectionStatus();
      if (!conn.configured) return;
      const prefs = await getTelegramPreferences();
      if (!isCategoryEnabled(prefs, category)) return;
      const html = formatMessageHtml(category, title, fields);
      const result = await deliverToTelegramApi(html, inlineKeyboard);
      if (!result.ok && result.error) {
        console.warn('[Telegram Alert] Delivery failed:', result.error);
      }
    } catch (err) {
      console.warn(
        '[Telegram Alert] Unexpected error:',
        err instanceof Error ? err.message : 'unknown'
      );
    }
  })();
}

/**
 * Sends an immediate test alert and awaits the real Telegram API response.
 */
export async function sendTelegramTestAlert(): Promise<{ ok: boolean; error?: string }> {
  const html = formatMessageHtml('admin', 'Telegram Bot Connected — DropifyCommerce', [
    ['Status', 'Real-time alerts & Approve/Reject controls active'],
    ['Coverage', 'Sign ups, logins, IP addresses, deposits, withdrawals, tasks, store orders, wallet changes & admin actions'],
    ['Security', 'Passwords, PINs, and secrets are never transmitted'],
  ]);
  return deliverToTelegramApi(html);
}

export interface TelegramReviewOutcome {
  ok: boolean;
  alreadyProcessed?: boolean;
  summaryText: string;
  alertText: string;
}

interface TelegramUpdate {
  update_id: number;
  callback_query?: {
    id: string;
    data?: string;
    from?: { id?: number; username?: string; first_name?: string };
    message?: {
      message_id?: number;
      text?: string;
      chat?: { id?: number | string; username?: string };
    };
  };
}

/**
 * Starts a secure server-side long-polling loop for inline Approve / Reject buttons.
 * Strictly authorizes callbacks only from the configured TELEGRAM_CHAT_ID.
 */
export function startTelegramCallbackPoller(
  onReviewDecision: (
    txId: string,
    decision: 'approved' | 'rejected',
    actorLabel: string
  ) => Promise<TelegramReviewOutcome>,
  onUnblockIp?: (ip: string, actorLabel: string) => Promise<TelegramReviewOutcome>
): void {
  if (pollerStarted) return;
  pollerStarted = true;

  const { chatId: configuredChatId, token } = readBotEnv();
  if (!isValidToken(token) || !isValidChatId(configuredChatId)) {
    console.info('[Telegram Poller] Waiting for TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID secrets.');
    return;
  }

  pollerActive = true;
  let offset = 0;

  void (async () => {
    while (pollerActive) {
      try {
        const res = await telegramPost<TelegramUpdate[]>(
          'getUpdates',
          {
            offset,
            timeout: 20,
            allowed_updates: ['callback_query'],
          },
          28_000
        );

        if (!res.ok) {
          if (res.status === 409) {
            console.warn(
              '[Telegram Poller] Conflict (another poller or webhook active). Retrying in 15s.'
            );
            await new Promise((r) => setTimeout(r, 15_000));
          } else {
            await new Promise((r) => setTimeout(r, 5_000));
          }
          continue;
        }

        const updates = Array.isArray(res.result) ? res.result : [];
        for (const update of updates) {
          offset = Math.max(offset, update.update_id + 1);
          const cb = update.callback_query;
          if (!cb?.id) continue;

          const callbackChatId = String(cb.message?.chat?.id ?? '');
          const callbackChatUsername = String(cb.message?.chat?.username ?? '').toLowerCase();
          const senderId = String(cb.from?.id ?? '');
          const authorized = configuredChatId.startsWith('@')
            ? callbackChatUsername === configuredChatId.slice(1).toLowerCase()
            : callbackChatId === configuredChatId;

          if (!authorized) {
            await telegramPost('answerCallbackQuery', {
              callback_query_id: cb.id,
              text: 'Unauthorized chat.',
              show_alert: true,
            });
            continue;
          }

          const rawData = String(cb.data ?? '');
          const actorLabel = cb.from?.username
            ? `Telegram (@${cb.from.username})`
            : `Telegram Admin (${senderId || 'owner'})`;

          const unblockMatch = /^unip:([0-9a-fA-F.:]{3,45})$/.exec(rawData);
          if (unblockMatch && onUnblockIp) {
            const targetIp = unblockMatch[1]!;
            const outcome = await onUnblockIp(targetIp, actorLabel);
            await telegramPost('answerCallbackQuery', {
              callback_query_id: cb.id,
              text: outcome.alertText.slice(0, 190),
              show_alert: !outcome.ok,
            });
            const messageId = cb.message?.message_id;
            if (messageId && callbackChatId) {
              const originalText = String(cb.message?.text ?? '').trim();
              const updatedHtml = [
                escapeHtml(originalText.slice(0, 3200)),
                '',
                '──────────────────',
                `<b>${escapeHtml(outcome.summaryText)}</b>`,
                `🕒 <code>${escapeHtml(formatTimestamp())}</code>`,
              ].join('\n');
              const edited = await telegramPost('editMessageText', {
                chat_id: callbackChatId,
                message_id: messageId,
                text: updatedHtml,
                parse_mode: 'HTML',
                disable_web_page_preview: true,
              });
              if (!edited.ok) {
                await telegramPost('editMessageReplyMarkup', {
                  chat_id: callbackChatId,
                  message_id: messageId,
                  reply_markup: { inline_keyboard: [] },
                });
              }
            }
            continue;
          }

          const match = /^txr:(a|r):([A-Za-z0-9_-]{3,48})$/.exec(rawData);
          if (!match) {
            await telegramPost('answerCallbackQuery', {
              callback_query_id: cb.id,
              text: 'Unknown action.',
              show_alert: false,
            });
            continue;
          }

          const decision: 'approved' | 'rejected' = match[1] === 'a' ? 'approved' : 'rejected';
          const txId = match[2]!;

          const outcome = await onReviewDecision(txId, decision, actorLabel);

          await telegramPost('answerCallbackQuery', {
            callback_query_id: cb.id,
            text: outcome.alertText.slice(0, 190),
            show_alert: !outcome.ok,
          });

          const messageId = cb.message?.message_id;
          if (messageId && callbackChatId && (outcome.ok || outcome.alreadyProcessed)) {
            const originalText = String(cb.message?.text ?? '').trim();
            const updatedHtml = [
              escapeHtml(originalText.slice(0, 3200)),
              '',
              '──────────────────',
              `<b>${escapeHtml(outcome.summaryText)}</b>`,
              `🕒 <code>${escapeHtml(formatTimestamp())}</code>`,
            ].join('\n');

            const edited = await telegramPost('editMessageText', {
              chat_id: callbackChatId,
              message_id: messageId,
              text: updatedHtml,
              parse_mode: 'HTML',
              disable_web_page_preview: true,
            });

            if (!edited.ok) {
              await telegramPost('editMessageReplyMarkup', {
                chat_id: callbackChatId,
                message_id: messageId,
                reply_markup: { inline_keyboard: [] },
              });
            }
          }
        }
      } catch (err) {
        console.warn(
          '[Telegram Poller] Loop error:',
          err instanceof Error ? err.message : 'unknown'
        );
        await new Promise((r) => setTimeout(r, 5_000));
      }
    }
  })();
}
