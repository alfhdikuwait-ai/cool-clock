import React from 'react';
import {
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  AlarmClock,
  Timer,
  Globe,
  ArrowRight,
} from 'lucide-react';
import {
  ActiveTab,
  AlarmItem,
  ClockDisplayStyle,
  ClockSettings,
  TimerItem,
  WorldCity,
} from '../types/clock';
import {
  formatAlarmTime,
  formatClockParts,
  formatCountdownShort,
  formatTimerDisplay,
  getDayOfYear,
  getISOWeekNumber,
  getLocalTimezoneInfo,
  getNextAlarmOccurrence,
} from '../utils/time';
import { FlipClockDisplay } from './FlipClockDisplay';
import { SevenSegmentDisplay } from './SevenSegmentDisplay';

interface ClockViewProps {
  now: Date;
  settings: ClockSettings;
  onUpdateSettings: (partial: Partial<ClockSettings>) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  alarms: AlarmItem[];
  timers: TimerItem[];
  worldCities: WorldCity[];
  onNavigate: (tab: ActiveTab) => void;
}

const DISPLAY_STYLES: { id: ClockDisplayStyle; label: string }[] = [
  { id: 'digital', label: 'Digital' },
  { id: 'flip', label: 'Split-Flap' },
  { id: 'segment', label: '7-Segment' },
];

export const ClockView: React.FC<ClockViewProps> = ({
  now,
  settings,
  onUpdateSettings,
  isFullscreen,
  onToggleFullscreen,
  alarms,
  timers,
  worldCities,
  onNavigate,
}) => {
  const { hours, minutes, seconds, period } = formatClockParts(now, settings.use24Hour);
  const colonVisible = !settings.blinkColon || now.getSeconds() % 2 === 0;

  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const dayOfYear = getDayOfYear(now);
  const weekNum = getISOWeekNumber(now);
  const { zone, offset } = getLocalTimezoneInfo(now);

  // Compute nearest upcoming alarm
  const nextAlarmInfo = React.useMemo(() => {
    let best: { alarm: AlarmItem; date: Date } | null = null;
    for (const alarm of alarms) {
      const occ = getNextAlarmOccurrence(alarm, now);
      if (occ && (!best || occ.getTime() < best.date.getTime())) {
        best = { alarm, date: occ };
      }
    }
    return best;
  }, [alarms, now]);

  // Compute active/running timer
  const activeTimers = timers.filter((t) => t.isRunning || (t.remainingMs > 0 && t.remainingMs < t.totalMs));
  const primaryTimer = activeTimers[0] ?? null;

  // Pick up to 2 world cities for the quick glance row
  const glanceCities = worldCities.slice(0, 2);

  return (
    <div className={`w-full flex flex-col ${isFullscreen ? 'min-h-screen justify-center px-6 py-8' : 'gap-10'}`}>
      {/* Focal Clock Stage */}
      <section
        className={`relative w-full flex flex-col items-center justify-center text-center transition-colors ${
          isFullscreen ? 'py-8' : 'rounded-2xl px-6 py-12 sm:py-16 md:py-20 border'
        }`}
        style={
          isFullscreen
            ? undefined
            : {
                backgroundColor: 'var(--cc-surface)',
                borderColor: 'var(--cc-border)',
              }
        }
      >
        {/* Fullscreen top-right exit button */}
        {isFullscreen && (
          <div className="fixed top-5 right-5 z-30 flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: 'var(--cc-surface)',
                borderColor: 'var(--cc-border)',
                color: 'var(--cc-text)',
              }}
            >
              <Minimize2 className="w-4 h-4" />
              Exit Fullscreen
            </button>
          </div>
        )}

        {/* Primary Time Readout */}
        <div className="w-full flex items-center justify-center py-2 sm:py-4">
          {settings.displayStyle === 'digital' && (
            <div
              className={`font-mono-tabular font-semibold tracking-tight leading-none select-none inline-flex items-baseline justify-center digit-glow ${
                isFullscreen
                  ? 'text-[16vw] sm:text-[14vw] lg:text-[12rem]'
                  : 'text-[3.75rem] sm:text-[6.25rem] md:text-[8rem] lg:text-[9.25rem]'
              }`}
              style={{ color: 'var(--cc-digit)' }}
              aria-live="off"
            >
              <span>{hours}</span>
              <span
                className="mx-0.5 sm:mx-1.5 transition-opacity duration-150"
                style={{ opacity: colonVisible ? 0.92 : 0.2 }}
              >
                :
              </span>
              <span>{minutes}</span>
              {settings.showSeconds && (
                <>
                  <span
                    className="mx-0.5 sm:mx-1.5 transition-opacity duration-150"
                    style={{ opacity: colonVisible ? 0.92 : 0.2 }}
                  >
                    :
                  </span>
                  <span style={{ opacity: 0.78 }}>{seconds}</span>
                </>
              )}
              {period && (
                <span
                  className={`font-display font-semibold ml-2.5 sm:ml-4 tracking-wide ${
                    isFullscreen ? 'text-2xl sm:text-4xl lg:text-5xl' : 'text-xl sm:text-3xl md:text-4xl'
                  }`}
                  style={{ color: 'var(--cc-accent)' }}
                >
                  {period}
                </span>
              )}
            </div>
          )}

          {settings.displayStyle === 'flip' && (
            <FlipClockDisplay
              hours={hours}
              minutes={minutes}
              seconds={seconds}
              period={period}
              showSeconds={settings.showSeconds}
              fullscreen={isFullscreen}
            />
          )}

          {settings.displayStyle === 'segment' && (
            <SevenSegmentDisplay
              hours={hours}
              minutes={minutes}
              seconds={seconds}
              period={period}
              showSeconds={settings.showSeconds}
              colonVisible={colonVisible}
              fullscreen={isFullscreen}
            />
          )}
        </div>

        {/* Unboxed Date & Timezone Metadata */}
        {settings.showDate && (
          <div className="mt-6 sm:mt-8 flex flex-col items-center gap-1.5">
            <p
              className={`font-display font-medium tracking-tight ${
                isFullscreen ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
              }`}
              style={{ color: 'var(--cc-text)' }}
            >
              {formattedDate}
            </p>
            <div
              className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-sm tabular-nums"
              style={{ color: 'var(--cc-text-muted)' }}
            >
              <span>{zone}</span>
              <span aria-hidden="true">·</span>
              <span>{offset}</span>
              <span aria-hidden="true">·</span>
              <span>Week {weekNum}</span>
              <span aria-hidden="true">·</span>
              <span>Day {dayOfYear}</span>
            </div>
          </div>
        )}

        {/* Workspace Control Bar (Clean, single-line controls) */}
        <div
          className={`mt-8 sm:mt-10 pt-6 w-full max-w-4xl border-t flex flex-wrap items-center justify-between gap-4 ${
            isFullscreen ? 'opacity-85 hover:opacity-100 transition-opacity' : ''
          }`}
          style={{ borderColor: 'var(--cc-border)' }}
        >
          {/* Display Style Segmented Control */}
          <div
            className="inline-flex items-center p-1 rounded-lg"
            style={{ backgroundColor: 'var(--cc-surface-alt)' }}
            role="group"
            aria-label="Clock display style"
          >
            {DISPLAY_STYLES.map((style) => {
              const active = settings.displayStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => onUpdateSettings({ displayStyle: style.id })}
                  className="px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--cc-surface)',
                          color: 'var(--cc-text)',
                          boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                        }
                      : {
                          color: 'var(--cc-text-muted)',
                        }
                  }
                >
                  {style.label}
                </button>
              );
            })}
          </div>

          {/* Toggle Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onUpdateSettings({ use24Hour: !settings.use24Hour })}
              className="px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: settings.use24Hour ? 'var(--cc-accent)' : 'transparent',
                borderColor: settings.use24Hour ? 'var(--cc-accent)' : 'var(--cc-border)',
                color: settings.use24Hour ? 'var(--cc-accent-fg)' : 'var(--cc-text)',
              }}
            >
              {settings.use24Hour ? '24-Hour' : '12-Hour'}
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ showSeconds: !settings.showSeconds })}
              className="px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: settings.showSeconds ? 'var(--cc-surface-alt)' : 'transparent',
                borderColor: 'var(--cc-border)',
                color: settings.showSeconds ? 'var(--cc-text)' : 'var(--cc-text-muted)',
              }}
            >
              Seconds
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ showDate: !settings.showDate })}
              className="px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: settings.showDate ? 'var(--cc-surface-alt)' : 'transparent',
                borderColor: 'var(--cc-border)',
                color: settings.showDate ? 'var(--cc-text)' : 'var(--cc-text-muted)',
              }}
            >
              Date
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ hourlyChime: !settings.hourlyChime })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: settings.hourlyChime ? 'var(--cc-surface-alt)' : 'transparent',
                borderColor: 'var(--cc-border)',
                color: settings.hourlyChime ? 'var(--cc-text)' : 'var(--cc-text-muted)',
              }}
              title="Play a soft chime at the top of every hour"
            >
              {settings.hourlyChime ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
              Chime
            </button>

            {!isFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  borderColor: 'var(--cc-border)',
                  color: 'var(--cc-text)',
                }}
                title="Enter distraction-free fullscreen clock (Shortcut: F)"
              >
                <Maximize2 className="w-4 h-4" />
                Fullscreen
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Quick Glance Strip (Hidden in Fullscreen) */}
      {!isFullscreen && (
        <section
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
          aria-label="Quick overview"
        >
          {/* Next Alarm Card */}
          <button
            type="button"
            onClick={() => onNavigate('alarms')}
            className="text-left p-6 rounded-xl border transition-colors cursor-pointer group flex flex-col justify-between gap-4"
            style={{
              backgroundColor: 'var(--cc-surface)',
              borderColor: 'var(--cc-border)',
            }}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-sm font-medium" style={{ color: 'var(--cc-text-muted)' }}>
                Next Alarm
              </span>
              <AlarmClock className="w-4 h-4" style={{ color: 'var(--cc-text-muted)' }} />
            </div>

            {nextAlarmInfo ? (
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono-tabular text-3xl font-semibold" style={{ color: 'var(--cc-text)' }}>
                    {formatAlarmTime(nextAlarmInfo.alarm.hour, nextAlarmInfo.alarm.minute, settings.use24Hour).time}
                  </span>
                  {!settings.use24Hour && (
                    <span className="text-sm font-semibold" style={{ color: 'var(--cc-accent)' }}>
                      {formatAlarmTime(nextAlarmInfo.alarm.hour, nextAlarmInfo.alarm.minute, settings.use24Hour).period}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm truncate" style={{ color: 'var(--cc-text-muted)' }}>
                  {nextAlarmInfo.alarm.label || 'Alarm'} · in{' '}
                  {formatCountdownShort(nextAlarmInfo.date.getTime() - now.getTime())}
                </p>
              </div>
            ) : (
              <div>
                <p className="font-display text-lg font-medium" style={{ color: 'var(--cc-text)' }}>
                  No active alarms
                </p>
                <p className="mt-1 text-sm inline-flex items-center gap-1" style={{ color: 'var(--cc-accent)' }}>
                  Set an alarm <ArrowRight className="w-3.5 h-3.5" />
                </p>
              </div>
            )}
          </button>

          {/* Active Timers Card */}
          <button
            type="button"
            onClick={() => onNavigate('timers')}
            className="text-left p-6 rounded-xl border transition-colors cursor-pointer group flex flex-col justify-between gap-4"
            style={{
              backgroundColor: 'var(--cc-surface)',
              borderColor: 'var(--cc-border)',
            }}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-sm font-medium" style={{ color: 'var(--cc-text-muted)' }}>
                Timers & Focus
              </span>
              <Timer className="w-4 h-4" style={{ color: 'var(--cc-text-muted)' }} />
            </div>

            {primaryTimer ? (
              <div>
                <div className="font-mono-tabular text-3xl font-semibold" style={{ color: 'var(--cc-text)' }}>
                  {formatTimerDisplay(primaryTimer.remainingMs)}
                </div>
                <p className="mt-1 text-sm truncate" style={{ color: 'var(--cc-text-muted)' }}>
                  {primaryTimer.label} · {primaryTimer.isRunning ? 'Running' : 'Paused'}
                  {activeTimers.length > 1 ? ` · +${activeTimers.length - 1} more` : ''}
                </p>
              </div>
            ) : (
              <div>
                <p className="font-display text-lg font-medium" style={{ color: 'var(--cc-text)' }}>
                  Ready for countdowns
                </p>
                <p className="mt-1 text-sm inline-flex items-center gap-1" style={{ color: 'var(--cc-accent)' }}>
                  Start a timer or Pomodoro <ArrowRight className="w-3.5 h-3.5" />
                </p>
              </div>
            )}
          </button>

          {/* World Time Glance Card */}
          <button
            type="button"
            onClick={() => onNavigate('world')}
            className="text-left p-6 rounded-xl border transition-colors cursor-pointer group flex flex-col justify-between gap-4"
            style={{
              backgroundColor: 'var(--cc-surface)',
              borderColor: 'var(--cc-border)',
            }}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-sm font-medium" style={{ color: 'var(--cc-text-muted)' }}>
                World Time
              </span>
              <Globe className="w-4 h-4" style={{ color: 'var(--cc-text-muted)' }} />
            </div>

            {glanceCities.length > 0 ? (
              <div className="flex flex-col gap-2">
                {glanceCities.map((city) => {
                  const formatted = new Intl.DateTimeFormat('en-US', {
                    timeZone: city.timezone,
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: !settings.use24Hour,
                  }).format(now);
                  return (
                    <div key={city.id} className="flex items-baseline justify-between gap-3">
                      <span className="text-sm font-medium truncate" style={{ color: 'var(--cc-text)' }}>
                        {city.city}
                      </span>
                      <span className="font-mono-tabular text-base font-semibold shrink-0" style={{ color: 'var(--cc-text)' }}>
                        {formatted}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div>
                <p className="font-display text-lg font-medium" style={{ color: 'var(--cc-text)' }}>
                  Track global zones
                </p>
                <p className="mt-1 text-sm inline-flex items-center gap-1" style={{ color: 'var(--cc-accent)' }}>
                  Add world cities <ArrowRight className="w-3.5 h-3.5" />
                </p>
              </div>
            )}
          </button>
        </section>
      )}
    </div>
  );
};
