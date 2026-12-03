import React from 'react';

interface FlipClockDisplayProps {
  hours: string;
  minutes: string;
  seconds: string;
  period: string;
  showSeconds: boolean;
  fullscreen?: boolean;
}

function FlipUnit({
  value,
  label,
  periodBadge,
  fullscreen,
  compact,
}: {
  value: string;
  label: string;
  periodBadge?: string;
  fullscreen?: boolean;
  compact?: boolean;
}) {
  const cardSize = fullscreen
    ? compact
      ? 'w-24 sm:w-32 md:w-40 h-28 sm:h-40 md:h-48 text-5xl sm:text-7xl md:text-8xl'
      : 'w-32 sm:w-48 md:w-64 h-36 sm:h-52 md:h-68 text-6xl sm:text-8xl md:text-[10rem]'
    : compact
      ? 'w-20 sm:w-28 md:w-32 h-24 sm:h-32 md:h-36 text-4xl sm:text-6xl md:text-7xl'
      : 'w-28 sm:w-40 md:w-52 h-32 sm:h-44 md:h-56 text-6xl sm:text-8xl md:text-[7.75rem]';

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div
        key={value}
        className={`relative rounded-xl flex items-center justify-center font-mono-tabular font-semibold tracking-tight overflow-hidden select-none animate-flap-tick ${cardSize}`}
        style={{
          backgroundColor: 'var(--cc-flap-bg)',
          color: 'var(--cc-flap-text)',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.14)',
        }}
      >
        {/* Top sheen */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1/2"
          style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0) 100%)' }}
        />

        {/* Period marker on hours flap */}
        {periodBadge && (
          <span
            className="absolute top-2.5 left-3 sm:top-3.5 sm:left-4 text-xs sm:text-sm font-sans font-semibold tracking-wide"
            style={{ color: 'var(--cc-accent)' }}
          >
            {periodBadge}
          </span>
        )}

        <span className="leading-none digit-glow">{value}</span>

        {/* Split-flap mechanical center hinge */}
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2"
          style={{ backgroundColor: 'var(--cc-flap-line)' }}
        />
        <div
          className="pointer-events-none absolute left-1.5 top-1/2 w-1.5 h-3 -translate-y-1/2 rounded-sm opacity-40"
          style={{ backgroundColor: 'var(--cc-flap-line)' }}
        />
        <div
          className="pointer-events-none absolute right-1.5 top-1/2 w-1.5 h-3 -translate-y-1/2 rounded-sm opacity-40"
          style={{ backgroundColor: 'var(--cc-flap-line)' }}
        />
      </div>

      <span className="text-xs font-medium" style={{ color: 'var(--cc-text-muted)' }}>
        {label}
      </span>
    </div>
  );
}

export const FlipClockDisplay: React.FC<FlipClockDisplayProps> = ({
  hours,
  minutes,
  seconds,
  period,
  showSeconds,
  fullscreen = false,
}) => {
  return (
    <div
      className="inline-flex items-end justify-center gap-3 sm:gap-5 md:gap-6"
      aria-label={`${hours}:${minutes}${showSeconds ? `:${seconds}` : ''} ${period}`.trim()}
    >
      <FlipUnit value={hours} label="Hours" periodBadge={period} fullscreen={fullscreen} />
      <FlipUnit value={minutes} label="Minutes" fullscreen={fullscreen} />
      {showSeconds && (
        <FlipUnit value={seconds} label="Seconds" fullscreen={fullscreen} compact />
      )}
    </div>
  );
};
