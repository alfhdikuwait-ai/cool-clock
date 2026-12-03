import React from 'react';

interface SevenSegmentDisplayProps {
  hours: string;
  minutes: string;
  seconds: string;
  period: string;
  showSeconds: boolean;
  colonVisible: boolean;
  fullscreen?: boolean;
}

// Segment map: [a (top), b (top-right), c (bottom-right), d (bottom), e (bottom-left), f (top-left), g (middle)]
const DIGIT_SEGMENTS: Record<string, boolean[]> = {
  '0': [true, true, true, true, true, true, false],
  '1': [false, true, true, false, false, false, false],
  '2': [true, true, false, true, true, false, true],
  '3': [true, true, true, true, false, false, true],
  '4': [false, true, true, false, false, true, true],
  '5': [true, false, true, true, false, true, true],
  '6': [true, false, true, true, true, true, true],
  '7': [true, true, true, false, false, false, false],
  '8': [true, true, true, true, true, true, true],
  '9': [true, true, true, true, false, true, true],
};

function SegmentDigit({ digit, className }: { digit: string; className: string }) {
  const active = DIGIT_SEGMENTS[digit] ?? DIGIT_SEGMENTS['0'];

  const segColor = (on: boolean) => (on ? 'var(--cc-digit)' : 'var(--cc-border)');
  const segOpacity = (on: boolean) => (on ? 1 : 0.22);

  return (
    <svg
      viewBox="0 0 60 104"
      className={className}
      aria-hidden="true"
    >
      {/* a - top */}
      <polygon
        points="11,4 49,4 43,12 17,12"
        fill={segColor(active[0])}
        opacity={segOpacity(active[0])}
      />
      {/* b - top right */}
      <polygon
        points="52,7 56,11 54,48 48,51 45,45 47,14"
        fill={segColor(active[1])}
        opacity={segOpacity(active[1])}
      />
      {/* c - bottom right */}
      <polygon
        points="48,53 54,56 52,93 48,97 44,90 45,59"
        fill={segColor(active[2])}
        opacity={segOpacity(active[2])}
      />
      {/* d - bottom */}
      <polygon
        points="16,92 44,92 49,100 11,100"
        fill={segColor(active[3])}
        opacity={segOpacity(active[3])}
      />
      {/* e - bottom left */}
      <polygon
        points="12,53 15,59 14,90 8,97 6,93 8,56"
        fill={segColor(active[4])}
        opacity={segOpacity(active[4])}
      />
      {/* f - top left */}
      <polygon
        points="8,7 14,14 15,45 12,51 6,48 8,11"
        fill={segColor(active[5])}
        opacity={segOpacity(active[5])}
      />
      {/* g - middle */}
      <polygon
        points="13,52 18,47 42,47 47,52 42,57 18,57"
        fill={segColor(active[6])}
        opacity={segOpacity(active[6])}
      />
    </svg>
  );
}

function SegmentColon({ visible, className }: { visible: boolean; className: string }) {
  return (
    <svg viewBox="0 0 20 104" className={className} aria-hidden="true">
      <circle
        cx="10"
        cy="34"
        r="5"
        fill="var(--cc-digit)"
        opacity={visible ? 0.95 : 0.16}
      />
      <circle
        cx="10"
        cy="70"
        r="5"
        fill="var(--cc-digit)"
        opacity={visible ? 0.95 : 0.16}
      />
    </svg>
  );
}

export const SevenSegmentDisplay: React.FC<SevenSegmentDisplayProps> = ({
  hours,
  minutes,
  seconds,
  period,
  showSeconds,
  colonVisible,
  fullscreen = false,
}) => {
  const digitSize = fullscreen
    ? 'w-14 sm:w-24 md:w-32 lg:w-40 h-auto'
    : 'w-12 sm:w-20 md:w-24 lg:w-28 h-auto';
  const secDigitSize = fullscreen
    ? 'w-10 sm:w-16 md:w-20 lg:w-24 h-auto'
    : 'w-8 sm:w-12 md:w-16 h-auto';
  const colonSize = fullscreen
    ? 'w-4 sm:w-6 md:w-8 h-auto'
    : 'w-3 sm:w-5 md:w-6 h-auto';

  return (
    <div
      className="inline-flex items-end justify-center gap-1.5 sm:gap-3 select-none"
      aria-label={`${hours}:${minutes}${showSeconds ? `:${seconds}` : ''} ${period}`.trim()}
    >
      <div className="flex items-center gap-1 sm:gap-2">
        <SegmentDigit digit={hours[0]} className={digitSize} />
        <SegmentDigit digit={hours[1]} className={digitSize} />
      </div>

      <SegmentColon visible={colonVisible} className={colonSize} />

      <div className="flex items-center gap-1 sm:gap-2">
        <SegmentDigit digit={minutes[0]} className={digitSize} />
        <SegmentDigit digit={minutes[1]} className={digitSize} />
      </div>

      {showSeconds && (
        <div className="flex items-end gap-1 sm:gap-1.5 ml-1 sm:ml-2 pb-1">
          <SegmentDigit digit={seconds[0]} className={secDigitSize} />
          <SegmentDigit digit={seconds[1]} className={secDigitSize} />
        </div>
      )}

      {period && (
        <span
          className="font-mono-tabular font-semibold tracking-wider ml-2 sm:ml-3 pb-1 sm:pb-2 text-lg sm:text-2xl md:text-3xl"
          style={{ color: 'var(--cc-accent)' }}
        >
          {period}
        </span>
      )}
    </div>
  );
};
