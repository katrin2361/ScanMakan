import React, { useMemo } from 'react';
import QRCode from 'qrcode';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  label?: string;
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({
  value,
  size = 72,
  label = 'QR Code',
}) => {
  const { modules, moduleCount, pathData } = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const data = qr.modules.data;
    const parts: string[] = [];

    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (data[r * count + c]) {
          parts.push(`M${c},${r}h1v1h-1z`);
        }
      }
    }

    return {
      modules: count,
      moduleCount: count,
      pathData: parts.join(''),
    };
  }, [value]);

  const margin = 2;
  const viewSize = modules + margin * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`${-margin} ${-margin} ${viewSize} ${viewSize}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
      data-modules={moduleCount}
      className="block bg-white"
    >
      <rect
        x={-margin}
        y={-margin}
        width={viewSize}
        height={viewSize}
        fill="#FFFFFF"
      />
      <path d={pathData} fill="#1F1B17" />
    </svg>
  );
};

export async function downloadQrPng(value: string, filename: string): Promise<void> {
  const dataUrl = await QRCode.toDataURL(value, {
    width: 1024,
    margin: 3,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#1F1B17',
      light: '#FFFFFF',
    },
  });
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  link.click();
}
