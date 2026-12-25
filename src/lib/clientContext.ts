export interface ClientGeoCoords {
  lat: number;
  lng: number;
  accuracy?: number;
}

interface HighEntropyUserAgentData {
  model?: string;
  platform?: string;
  platformVersion?: string;
  getHighEntropyValues?: (
    hints: string[]
  ) => Promise<{ model?: string; platform?: string; platformVersion?: string }>;
}

let cachedDeviceModel: string | null = null;
let cachedTimezone: string | null = null;
let cachedCoords: ClientGeoCoords | null = null;
let locationInitStarted = false;
let locationPromptedOnce = false;
let coordsUpdatedAt = 0;

function sanitizeHeaderValue(value: string, maxLen = 140): string {
  return value.replace(/[\r\n\t]+/g, ' ').replace(/[^\x20-\x7E]/g, '').trim().slice(0, maxLen);
}

function parseDeviceFromUserAgent(ua: string): string {
  if (!ua) return '';
  // Android often includes build/model right before "Build/"
  const androidMatch = /Android\s+([\d.]+)?(?:;\s*([^;)]+?))?\s*(?:Build\/|\))/i.exec(ua);
  if (androidMatch) {
    const ver = androidMatch[1] ? `Android ${androidMatch[1]}` : 'Android';
    const rawModel = (androidMatch[2] ?? '').replace(/;\s*wv$/i, '').trim();
    const meaningfulModel =
      rawModel && rawModel.toUpperCase() !== 'K' && rawModel.toLowerCase() !== 'linux'
        ? rawModel
        : '';
    return meaningfulModel ? `${meaningfulModel} (${ver})` : ver;
  }
  const iosMatch = /(iPhone|iPad|iPod)(?:.*?OS\s+([\d_]+))?/i.exec(ua);
  if (iosMatch) {
    const dev = iosMatch[1]!;
    const ver = iosMatch[2] ? `iOS ${iosMatch[2].replaceAll('_', '.')}` : 'iOS';
    return `${dev} (${ver})`;
  }
  if (/Macintosh|Mac OS X/i.test(ua)) return 'Mac';
  if (/Windows NT 10\.0/i.test(ua)) return 'Windows 10/11 PC';
  if (/Windows NT/i.test(ua)) return 'Windows PC';
  if (/CrOS/i.test(ua)) return 'Chromebook';
  if (/Linux/i.test(ua)) return 'Linux Device';
  return '';
}

async function resolveDeviceModel(): Promise<string> {
  if (cachedDeviceModel) return cachedDeviceModel;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  let model = '';
  try {
    const uaData = (navigator as Navigator & { userAgentData?: HighEntropyUserAgentData })
      .userAgentData;
    if (uaData?.getHighEntropyValues) {
      const hints = await uaData.getHighEntropyValues(['model', 'platform', 'platformVersion']);
      const hintModel = String(hints.model ?? '').trim();
      const hintPlatform = String(hints.platform ?? '').trim();
      const hintVer = String(hints.platformVersion ?? '').split('.')[0] ?? '';
      if (hintModel) {
        model = hintPlatform
          ? `${hintModel} (${hintPlatform}${hintVer && hintVer !== '0' ? ` ${hintVer}` : ''})`
          : hintModel;
      }
    }
  } catch {
    // Fallback to User-Agent parsing below
  }

  if (!model) {
    model = parseDeviceFromUserAgent(ua);
  }
  if (typeof window !== 'undefined' && window.screen?.width && window.screen?.height) {
    const res = `${window.screen.width}x${window.screen.height}`;
    model = model ? `${model} · ${res}` : res;
  }
  cachedDeviceModel = sanitizeHeaderValue(model, 120);
  return cachedDeviceModel;
}

function resolveTimezone(): string {
  if (cachedTimezone) return cachedTimezone;
  try {
    cachedTimezone = sanitizeHeaderValue(
      Intl.DateTimeFormat().resolvedOptions().timeZone || '',
      64
    );
  } catch {
    cachedTimezone = '';
  }
  return cachedTimezone;
}

function storePosition(pos: GeolocationPosition): void {
  const lat = Number(pos.coords.latitude);
  const lng = Number(pos.coords.longitude);
  const accuracy = Number(pos.coords.accuracy);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return;
  cachedCoords = {
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
    accuracy: Number.isFinite(accuracy) && accuracy >= 0 ? Math.round(accuracy) : undefined,
  };
  coordsUpdatedAt = Date.now();
}

function fetchCurrentGeoPosition(timeoutMs = 5000): void {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return;
  try {
    navigator.geolocation.getCurrentPosition(
      (pos) => storePosition(pos),
      () => {
        // Silently ignore denied/unavailable location so UX is never interrupted
      },
      { enableHighAccuracy: false, maximumAge: 60_000, timeout: timeoutMs }
    );
  } catch {
    // Ignore unsupported environments
  }
}

export function initClientContext(): void {
  if (typeof window === 'undefined' || locationInitStarted) return;
  locationInitStarted = true;
  void resolveDeviceModel();
  resolveTimezone();

  // Silently fetch location ONLY if the user has already granted permission
  if (navigator.permissions?.query) {
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((status) => {
        if (status.state === 'granted') {
          fetchCurrentGeoPosition(4000);
        }
        status.onchange = () => {
          if (status.state === 'granted') {
            fetchCurrentGeoPosition(4000);
          } else {
            cachedCoords = null;
          }
        };
      })
      .catch(() => {
        // Permissions API unavailable
      });
  }
}

/**
 * Gently triggers one non-blocking location read on auth or sensitive requests.
 * If already cached within 2 minutes, reuses it immediately.
 */
export function refreshOptionalLocation(): void {
  if (typeof window === 'undefined' || !navigator.geolocation) return;
  if (Date.now() - coordsUpdatedAt < 120_000 && cachedCoords) return;
  if (cachedCoords || !locationPromptedOnce) {
    locationPromptedOnce = true;
    fetchCurrentGeoPosition(4000);
  }
}

export function getClientContextHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  if (!locationInitStarted) {
    initClientContext();
  }
  const headers: Record<string, string> = {};
  const model = cachedDeviceModel || sanitizeHeaderValue(parseDeviceFromUserAgent(navigator.userAgent), 120);
  if (model) {
    headers['X-Device-Model'] = model;
  }
  const tz = resolveTimezone();
  if (tz) {
    headers['X-Device-Timezone'] = tz;
  }
  if (cachedCoords) {
    const loc = `${cachedCoords.lat},${cachedCoords.lng}${
      cachedCoords.accuracy !== undefined ? `,${cachedCoords.accuracy}` : ''
    }`;
    headers['X-User-Location'] = loc;
  }
  return headers;
}
