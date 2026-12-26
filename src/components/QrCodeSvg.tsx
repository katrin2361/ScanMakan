import React, { useMemo } from 'react';
import { buildQrMatrix } from '../utils/format';

interface QrCodeSvgProps {
  seed: number;
  size?: number;
  label?: string;
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({
  seed,
  size = 72,
  label = 'QR Code',
}) => {
  const { grid, modules } = useMemo(() => buildQrMatrix(seed), [seed]);
  const cell = Math.max(2, Math.floor(size / grid));
  const total = grid * cell;

  const renderFinder = (ox: number, oy: number, key: string) => (
    <g key={key}>
      <rect
        x={ox}
        y={oy}
        width={7 * cell}
        height={7 * cell}
        rx={Math.max(1.5, cell * 0.4)}
        fill="#1F1B17"
      />
      <rect
        x={ox + cell}
        y={oy + cell}
        width={5 * cell}
        height={5 * cell}
        rx={Math.max(1, cell * 0.25)}
        fill="#FFFFFF"
      />
      <rect
        x={ox + 2 * cell}
        y={oy + 2 * cell}
        width={3 * cell}
        height={3 * cell}
        rx={Math.max(0.75, cell * 0.2)}
        fill="#9B2F00"
      />
    </g>
  );

  return (
    <svg
      width={total}
      height={total}
      viewBox={`0 0 ${total} ${total}`}
      role="img"
      aria-label={label}
      className="block rounded-[3px] bg-white"
    >
      <rect x={0} y={0} width={total} height={total} fill="#FFFFFF" />
      {renderFinder(0, 0, 'tl')}
      {renderFinder((grid - 7) * cell, 0, 'tr')}
      {renderFinder(0, (grid - 7) * cell, 'bl')}
      {modules.map(({ r, c }) => (
        <rect
          key={`${r}-${c}`}
          x={c * cell}
          y={r * cell}
          width={cell}
          height={cell}
          fill="#1F1B17"
        />
      ))}
    </svg>
  );
};
