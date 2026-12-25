import { useEffect, useRef } from 'react';
import { RefreshCw, Zap } from 'lucide-react';

export function DropifyLogo({
  brandName,
  logoDataUrl,
  size = 'md',
}: {
  brandName: string;
  logoDataUrl: string | null;
  size?: 'sm' | 'md';
}) {
  const iconBox = size === 'sm' ? 'h-9 w-9 rounded-xl' : 'h-10 w-10 rounded-xl';
  const primaryWord = brandName.replace(/Commerce$/i, '') || brandName;
  const hasCommerceSuffix = /Commerce$/i.test(brandName);

  return (
    <div className="flex items-center gap-2.5 shrink-0 select-none">
      {logoDataUrl ? (
        <img
          src={logoDataUrl}
          alt={brandName}
          className={`${iconBox} object-cover border border-[#dbe8e8] bg-white`}
        />
      ) : (
        <div
          className={`${iconBox} hero-teal-card flex items-center justify-center text-white shadow-sm`}
          aria-hidden="true"
        >
          <Zap className="h-5 w-5 fill-white" />
        </div>
      )}
      <div className="flex flex-col leading-none">
        <span className="text-[16px] font-bold tracking-tight text-[#08333a] whitespace-nowrap">
          {primaryWord}
        </span>
        {hasCommerceSuffix && (
          <span className="text-[10px] font-semibold tracking-[0.2em] text-[#4e6f74] uppercase mt-0.5 whitespace-nowrap">
            Commerce
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Deterministic decorative placeholder QR matrix for the visual demo.
 * Does NOT encode any real wallet address so funds cannot accidentally be sent.
 */
export function DemoQrPlaceholder({ label }: { label: string }) {
  const cells = 15;
  const rects: Array<{ x: number; y: number }> = [];
  const seedBase = label.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 17);

  const isFinder = (r: number, c: number) =>
    (r < 5 && c < 5) || (r < 5 && c >= cells - 5) || (r >= cells - 5 && c < 5);

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      if (isFinder(r, c)) continue;
      // Leave clean center badge area
      if (r >= 5 && r <= 9 && c >= 4 && c <= 10) continue;
      const hash = (r * 31 + c * 17 + seedBase * 7) % 11;
      if (hash < 5) rects.push({ x: c, y: r });
    }
  }

  return (
    <div className="inline-flex flex-col items-center gap-2 rounded-2xl border border-[#dbe8e8] bg-white p-4 card-shadow">
      <svg
        width="176"
        height="176"
        viewBox={`0 0 ${cells} ${cells}`}
        role="img"
        aria-label={`Demo placeholder QR for ${label}`}
        className="rounded-lg bg-white"
      >
        {/* Top-left finder */}
        <rect x="0.5" y="0.5" width="4" height="4" rx="0.6" fill="none" stroke="#08333a" strokeWidth="1" />
        <rect x="1.6" y="1.6" width="1.8" height="1.8" rx="0.2" fill="#08333a" />
        {/* Top-right finder */}
        <rect x={cells - 4.5} y="0.5" width="4" height="4" rx="0.6" fill="none" stroke="#08333a" strokeWidth="1" />
        <rect x={cells - 3.4} y="1.6" width="1.8" height="1.8" rx="0.2" fill="#08333a" />
        {/* Bottom-left finder */}
        <rect x="0.5" y={cells - 4.5} width="4" height="4" rx="0.6" fill="none" stroke="#08333a" strokeWidth="1" />
        <rect x="1.6" y={cells - 3.4} width="1.8" height="1.8" rx="0.2" fill="#08333a" />

        {rects.map((pt, i) => (
          <rect
            key={i}
            x={pt.x + 0.12}
            y={pt.y + 0.12}
            width="0.76"
            height="0.76"
            rx="0.14"
            fill="#0b4f56"
          />
        ))}

        {/* Center Demo Label */}
        <rect x="3.8" y="5.6" width="7.4" height="3.8" rx="0.7" fill="#e6f6f4" stroke="#0f766e" strokeWidth="0.2" />
        <text
          x="7.5"
          y="7.35"
          textAnchor="middle"
          fontSize="1.15"
          fontWeight="700"
          fill="#08333a"
          fontFamily="IBM Plex Mono, monospace"
        >
          DEMO
        </text>
        <text
          x="7.5"
          y="8.7"
          textAnchor="middle"
          fontSize="0.8"
          fontWeight="600"
          fill="#0f766e"
          fontFamily="IBM Plex Mono, monospace"
        >
          {label}
        </text>
      </svg>
      <span className="text-[11px] font-medium text-[#5c7c81]">
        Placeholder QR · Do not send real funds
      </span>
    </div>
  );
}

export function generateCaptchaCode(): string {
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += Math.floor(Math.random() * 10).toString();
  }
  return out;
}

export function CaptchaWidget({
  code,
  onRefresh,
}: {
  code: string;
  onRefresh: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    const cssWidth = 152;
    const cssHeight = 48;
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clean high-contrast light surface
    ctx.fillStyle = '#f4f9f9';
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    // Subtle soft background dots (never heavy over characters)
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(15, 118, 110, 0.14)' : 'rgba(8, 51, 58, 0.10)';
      ctx.beginPath();
      ctx.arc(Math.random() * cssWidth, Math.random() * cssHeight, Math.random() * 1.1 + 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gentle diagonal background tint lines
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = 'rgba(15, 118, 110, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.random() * 20, Math.random() * cssHeight);
      ctx.lineTo(cssWidth - Math.random() * 20, Math.random() * cssHeight);
      ctx.stroke();
    }

    // Draw all 6 digits centered cleanly with generous padding (zero overlap)
    const padX = 18;
    const usableW = cssWidth - padX * 2;
    const step = usableW / Math.max(1, code.length - 1);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < code.length; i++) {
      ctx.save();
      const x = padX + i * step;
      const y = cssHeight / 2 + (i % 2 === 0 ? -1 : 1);
      const angle = ((i % 3) - 1) * 0.05;
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.font = '700 22px "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#08333a';
      ctx.fillText(code[i] ?? '', 0, 0);
      ctx.restore();
    }
  }, [code]);

  return (
    <div className="flex h-12 w-full sm:w-auto shrink-0 items-stretch overflow-hidden rounded-xl border border-[#dbe8e8] bg-[#f4f9f9]">
      <div className="flex flex-1 items-center justify-center bg-[#f4f9f9]">
        <canvas
          ref={canvasRef}
          onClick={onRefresh}
          role="img"
          aria-label={`Verification code: ${code.split('').join(' ')}`}
          title="Click to generate a new verification code"
          className="h-full w-[152px] block cursor-pointer select-none"
        />
      </div>
      <button
        type="button"
        onClick={onRefresh}
        title="Generate a new verification code"
        aria-label="Refresh verification code"
        className="group flex w-10 shrink-0 items-center justify-center border-l border-[#dbe8e8] bg-white text-[#0f766e] hover:bg-[#eef7f6] cursor-pointer transition-colors"
      >
        <RefreshCw className="h-4 w-4 group-hover:rotate-45 transition-transform" />
      </button>
    </div>
  );
}
