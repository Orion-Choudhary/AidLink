import React, { useState } from 'react';

const AIDLINK_HAIRLINE_TOKENS = {
  '--hairline-plate': '#ffffff',
  '--hairline-hi': '#0e632d',
  '--hairline-edge': '#64748b',
  '--hairline-mid': '#94a3b8',
  '--hairline-lo': '#cbd5e1',
  '--hairline-stroke': '1.05',
};

export default function HairlineFigure({
  component: FigureComponent,
  className = 'w-44 max-w-full',
  showReadout = false,
  plateColor = '#ffffff',
  ...props
}) {
  const [readout, setReadout] = useState('rest');

  return (
    <div
      className={`relative select-none ${className}`}
      style={{
        ...AIDLINK_HAIRLINE_TOKENS,
        '--hairline-plate': plateColor,
      }}
    >
      <FigureComponent
        theme="light"
        className="w-full"
        onRead={showReadout ? setReadout : undefined}
        {...props}
      />
      {showReadout && (
        <span
          className="pointer-events-none absolute top-2 right-2 font-mono text-[10px] tracking-wide px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-600"
          aria-live="polite"
        >
          {readout}
        </span>
      )}
    </div>
  );
}
