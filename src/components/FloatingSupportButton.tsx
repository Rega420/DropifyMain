import { X } from 'lucide-react';

function isSafeExternalUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:')
  );
}

function TelegramPlaneIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="h-6 w-6 -ml-0.5"
    >
      <path
        d="M21.93 4.35a.9.9 0 0 0-.96-.17L2.64 11.4a.9.9 0 0 0 .06 1.7l4.64 1.54 1.82 5.47a.85.85 0 0 0 1.44.3l2.63-2.55 4.46 3.27a.9.9 0 0 0 1.41-.54l3.15-15.46a.9.9 0 0 0-.32-.78Z"
        fill="currentColor"
      />
      <path
        d="M8.76 14.37 18.2 8.2a.22.22 0 0 1 .28.34l-7.63 7.3-.3 3.1a.2.2 0 0 1-.39.04l-1.4-4.61Z"
        fill="#1b8bc0"
        fillOpacity="0.45"
      />
    </svg>
  );
}

export function FloatingSupportButton({
  supportUrl,
  supportLabel,
  visible,
  hasBottomNav = true,
  onDismiss,
  onFallbackOpen,
}: {
  supportUrl?: string;
  supportLabel?: string;
  visible: boolean;
  hasBottomNav?: boolean;
  onDismiss: () => void;
  onFallbackOpen: () => void;
}) {
  if (!visible) return null;

  const trimmedUrl = (supportUrl ?? '').trim() || 'https://t.me/Shiba91';
  const hasSafeLink = isSafeExternalUrl(trimmedUrl);
  const label = supportLabel?.trim() || 'Telegram Support';
  const positionClass = hasBottomNav
    ? 'bottom-24 right-4 sm:right-6'
    : 'bottom-6 right-5 sm:right-7';
  const btnClass =
    'relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#29b6f6] via-[#229ed9] to-[#137ab3] text-white border-2 border-white shadow-[0_14px_30px_-8px_rgba(19,122,179,0.65)] hover:scale-105 active:scale-95 transition-transform cursor-pointer';

  return (
    <div className={`fixed ${positionClass} z-50 flex flex-col items-end`}>
      <div className="relative group">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full bg-[#229ed9]/30 animate-ping"
        />

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Hide floating support button"
          title="Hide support button"
          className="absolute -top-2 -right-2 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-[#dbe8e8] bg-white text-[#35575c] shadow-md hover:bg-[#fff1f2] hover:text-[#be123c] hover:border-[#fecdd3] cursor-pointer transition-colors"
        >
          <X className="h-3.5 w-3.5 stroke-[2.5]" />
        </button>

        {hasSafeLink ? (
          <a
            href={trimmedUrl}
            target={trimmedUrl.startsWith('mailto:') ? undefined : '_blank'}
            rel={trimmedUrl.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
            title={label}
            aria-label={label}
            className={btnClass}
          >
            <TelegramPlaneIcon />
          </a>
        ) : (
          <button
            type="button"
            onClick={onFallbackOpen}
            title={label}
            aria-label={label}
            className={btnClass}
          >
            <TelegramPlaneIcon />
          </button>
        )}
      </div>
    </div>
  );
}
