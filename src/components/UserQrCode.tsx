import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import QRCode from 'qrcode';

export function UserQrCode({
  value,
  codeLabel,
  size = 188,
}: {
  value: string;
  codeLabel: string;
  size?: number;
}) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#08333a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `dropify-invite-${codeLabel}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="rounded-2xl border border-[#dbe8e8] bg-white p-3 card-shadow">
        {dataUrl ? (
          <img
            src={dataUrl}
            alt={`Invitation QR code for ${codeLabel}`}
            width={size}
            height={size}
            className="block rounded-xl"
            style={{ width: size, height: size }}
          />
        ) : (
          <div
            className="flex items-center justify-center rounded-xl bg-[#f1f7f7] text-xs font-medium text-[#6c8a8f]"
            style={{ width: size, height: size }}
          >
            Generating QR...
          </div>
        )}
      </div>
      {dataUrl && (
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#cde7e3] bg-[#edf8f6] px-3.5 py-1.5 text-xs font-bold text-[#0b5159] hover:bg-[#0b5159] hover:text-white transition-colors cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Save QR Code</span>
        </button>
      )}
    </div>
  );
}
