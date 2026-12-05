import { useMemo } from 'react';
import { generateQrMatrix, qrMatrixToSvgPath } from '../utils/qrCode';

const QUIET_ZONE = 4;

interface LobbyQrCodeProps {
  url: string;
  className?: string;
}

export function LobbyQrCode({ url, className }: LobbyQrCodeProps) {
  const qrResult = useMemo(() => {
    try {
      const matrix = generateQrMatrix(url, 'M');
      return {
        ok: true as const,
        totalSize: matrix.size + QUIET_ZONE * 2,
        pathData: qrMatrixToSvgPath(matrix, QUIET_ZONE),
      };
    } catch {
      return { ok: false as const };
    }
  }, [url]);

  if (!qrResult.ok) {
    return (
      <div
        role="region"
        aria-label="Katılım bağlantısı"
        className={`rounded-xl bg-white p-3 text-center text-slate-950 ${className ?? ''}`.trim()}
      >
        <p className="text-xs font-bold text-slate-700">QR kodu oluşturulamadı</p>
        <p className="mt-1 text-xs font-semibold text-slate-950 [overflow-wrap:anywhere]">
          {url}
        </p>
      </div>
    );
  }

  const label = `Katılım QR kodu: ${url}`;

  return (
    <div className={`aspect-square rounded-xl bg-white p-2 ${className ?? ''}`.trim()}>
      <svg
        viewBox={`0 0 ${qrResult.totalSize} ${qrResult.totalSize}`}
        shapeRendering="crispEdges"
        role="img"
        aria-label={label}
        className="block h-full w-full"
      >
        <title>{label}</title>
        <rect width={qrResult.totalSize} height={qrResult.totalSize} fill="#ffffff" />
        <path d={qrResult.pathData} fill="#020617" />
      </svg>
    </div>
  );
}
