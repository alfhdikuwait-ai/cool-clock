import React, { useState } from 'react';
import { Play, Pause, RotateCcw, Plus, Trash2, Volume2 } from 'lucide-react';
import { SoundId, TimerItem } from '../types/clock';
import { SOUND_OPTIONS, soundEngine } from '../utils/sound';
import { formatTimerDisplay } from '../utils/time';

interface TimersViewProps {
  now: Date;
  use24Hour: boolean;
  timers: TimerItem[];
  onCreateTimer: (label: string, totalMs: number, sound: SoundId, autoStart?: boolean) => void;
  onToggleTimer: (id: string) => void;
  onResetTimer: (id: string) => void;
  onAddMinute: (id: string) => void;
  onDeleteTimer: (id: string) => void;
}

const QUICK_PRESETS = [
  { label: '1 min', ms: 60_000 },
  { label: '3 min', ms: 180_000 },
  { label: '5 min', ms: 300_000 },
  { label: '10 min', ms: 600_000 },
  { label: '15 min', ms: 900_000 },
  { label: '25 min', ms: 1_500_000 },
  { label: '45 min', ms: 2_700_000 },
  { label: '1 hour', ms: 3_600_000 },
];

type PomodoroPhase = 'focus' | 'short' | 'long';

const POMODORO_CONFIG: Record<PomodoroPhase, { label: string; minutes: number }> = {
  focus: { label: 'Focus Session', minutes: 25 },
  short: { label: 'Short Break', minutes: 5 },
  long: { label: 'Long Break', minutes: 15 },
};

export const TimersView: React.FC<TimersViewProps> = ({
  now,
  use24Hour,
  timers,
  onCreateTimer,
  onToggleTimer,
  onResetTimer,
  onAddMinute,
  onDeleteTimer,
}) => {
  const [mode, setMode] = useState<'countdown' | 'pomodoro'>('countdown');

  // Custom timer form state
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(5);
  const [seconds, setSeconds] = useState(0);
  const [label, setLabel] = useState('');
  const [sound, setSound] = useState<SoundId>('bell');

  // Pomodoro state
  const [pomoPhase, setPomoPhase] = useState<PomodoroPhase>('focus');
  const [pomoSessionsDone, setPomoSessionsDone] = useState(0);

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const totalMs = (hours * 3600 + minutes * 60 + seconds) * 1000;
    if (totalMs <= 0) return;

    const fallbackLabel =
      hours > 0
        ? `${hours}h ${minutes}m Timer`
        : minutes > 0
          ? `${minutes} min Timer`
          : `${seconds} sec Timer`;

    onCreateTimer(label.trim() || fallbackLabel, totalMs, sound, true);
    setLabel('');
  };

  const handleLaunchPomodoro = () => {
    const cfg = POMODORO_CONFIG[pomoPhase];
    const nextNumber = pomoPhase === 'focus' ? pomoSessionsDone + 1 : pomoSessionsDone;
    const title =
      pomoPhase === 'focus' ? `${cfg.label} #${nextNumber}` : cfg.label;
    onCreateTimer(title, cfg.minutes * 60_000, 'zen', true);
    if (pomoPhase === 'focus') {
      setPomoSessionsDone((prev) => prev + 1);
    }
  };

  return (
    <div className="w-full flex flex-col gap-8">
      {/* Header & Mode Switch */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight" style={{ color: 'var(--cc-text)' }}>
            Timers
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--cc-text-muted)' }}>
            Run simultaneous countdowns or structured Pomodoro focus blocks.
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-lg"
          style={{ backgroundColor: 'var(--cc-surface-alt)' }}
          role="group"
          aria-label="Timer workspace mode"
        >
          <button
            type="button"
            onClick={() => setMode('countdown')}
            className="px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={
              mode === 'countdown'
                ? {
                    backgroundColor: 'var(--cc-surface)',
                    color: 'var(--cc-text)',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                  }
                : { color: 'var(--cc-text-muted)' }
            }
          >
            Multi-Timer
          </button>
          <button
            type="button"
            onClick={() => setMode('pomodoro')}
            className="px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={
              mode === 'pomodoro'
                ? {
                    backgroundColor: 'var(--cc-surface)',
                    color: 'var(--cc-text)',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                  }
                : { color: 'var(--cc-text-muted)' }
            }
          >
            Pomodoro Focus
          </button>
        </div>
      </div>

      {/* Builder Section */}
      {mode === 'countdown' ? (
        <section
          className="p-6 sm:p-8 rounded-2xl border flex flex-col gap-6"
          style={{
            backgroundColor: 'var(--cc-surface)',
            borderColor: 'var(--cc-border)',
          }}
        >
          {/* Quick Presets */}
          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-medium" style={{ color: 'var(--cc-text-muted)' }}>
              Quick Start
            </span>
            <div className="flex flex-wrap gap-2">
              {QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onCreateTimer(`${preset.label} Timer`, preset.ms, sound, true)}
                  className="px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--cc-bg)',
                    borderColor: 'var(--cc-border)',
                    color: 'var(--cc-text)',
                  }}
                >
                  + {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Timer Builder */}
          <form
            onSubmit={handleCreateCustom}
            className="pt-6 border-t grid grid-cols-1 lg:grid-cols-12 gap-4 items-end"
            style={{ borderColor: 'var(--cc-border)' }}
          >
            <div className="lg:col-span-4 flex items-end gap-2">
              <div className="flex-1 flex flex-col gap-1.5">
                <label htmlFor="t-hrs" className="text-xs font-medium" style={{ color: 'var(--cc-text-muted)' }}>
                  Hours
                </label>
                <input
                  id="t-hrs"
                  type="number"
                  min={0}
                  max={99}
                  value={hours}
                  onChange={(e) => setHours(Math.max(0, Math.min(99, Number(e.target.value) || 0)))}
                  className="w-full font-mono-tabular text-xl font-semibold px-3 py-2.5 rounded-lg border text-center"
                  style={{
                    backgroundColor: 'var(--cc-bg)',
                    borderColor: 'var(--cc-border)',
                    color: 'var(--cc-text)',
                  }}
                />
              </div>
              <span className="pb-3 font-mono-tabular font-bold" style={{ color: 'var(--cc-text-muted)' }}>:</span>
              <div className="flex-1 flex flex-col gap-1.5">
                <label htmlFor="t-mins" className="text-xs font-medium" style={{ color: 'var(--cc-text-muted)' }}>
                  Minutes
                </label>
                <input
                  id="t-mins"
                  type="number"
                  min={0}
                  max={59}
                  value={minutes}
                  onChange={(e) => setMinutes(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                  className="w-full font-mono-tabular text-xl font-semibold px-3 py-2.5 rounded-lg border text-center"
                  style={{
                    backgroundColor: 'var(--cc-bg)',
                    borderColor: 'var(--cc-border)',
                    color: 'var(--cc-text)',
                  }}
                />
              </div>
              <span className="pb-3 font-mono-tabular font-bold" style={{ color: 'var(--cc-text-muted)' }}>:</span>
              <div className="flex-1 flex flex-col gap-1.5">
                <label htmlFor="t-secs" className="text-xs font-medium" style={{ color: 'var(--cc-text-muted)' }}>
                  Seconds
                </label>
                <input
                  id="t-secs"
                  type="number"
                  min={0}
                  max={59}
                  value={seconds}
                  onChange={(e) => setSeconds(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                  className="w-full font-mono-tabular text-xl font-semibold px-3 py-2.5 rounded-lg border text-center"
                  style={{
                    backgroundColor: 'var(--cc-bg)',
                    borderColor: 'var(--cc-border)',
                    color: 'var(--cc-text)',
                  }}
                />
              </div>
            </div>

            <div className="lg:col-span-3 flex flex-col gap-1.5">
              <label htmlFor="t-label" className="text-xs font-medium" style={{ color: 'var(--cc-text-muted)' }}>
                Timer Label
              </label>
              <input
                id="t-label"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Tea steep, Pasta, Workout..."
                maxLength={40}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border"
                style={{
                  backgroundColor: 'var(--cc-bg)',
                  borderColor: 'var(--cc-border)',
                  color: 'var(--cc-text)',
                }}
              />
            </div>

            <div className="lg:col-span-3 flex flex-col gap-1.5">
              <label htmlFor="t-sound" className="text-xs font-medium" style={{ color: 'var(--cc-text-muted)' }}>
                Finish Sound
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  id="t-sound"
                  value={sound}
                  onChange={(e) => setSound(e.target.value as SoundId)}
                  className="flex-1 px-3 py-2.5 text-sm rounded-lg border cursor-pointer"
                  style={{
                    backgroundColor: 'var(--cc-bg)',
                    borderColor: 'var(--cc-border)',
                    color: 'var(--cc-text)',
                  }}
                >
                  {SOUND_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => soundEngine.playOnce(sound)}
                  className="p-2.5 rounded-lg border cursor-pointer"
                  style={{ borderColor: 'var(--cc-border)', color: 'var(--cc-text)' }}
                  aria-label="Preview finish sound"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-2">
              <button
                type="submit"
                disabled={hours === 0 && minutes === 0 && seconds === 0}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-opacity whitespace-nowrap cursor-pointer disabled:opacity-40"
                style={{
                  backgroundColor: 'var(--cc-accent)',
                  color: 'var(--cc-accent-fg)',
                }}
              >
                <Plus className="w-4 h-4" />
                Start Timer
              </button>
            </div>
          </form>
        </section>
      ) : (
        <section
          className="p-6 sm:p-8 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-6"
          style={{
            backgroundColor: 'var(--cc-surface)',
            borderColor: 'var(--cc-border)',
          }}
        >
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(['focus', 'short', 'long'] as PomodoroPhase[]).map((phase) => {
                const active = pomoPhase === phase;
                return (
                  <button
                    key={phase}
                    type="button"
                    onClick={() => setPomoPhase(phase)}
                    className="px-4 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--cc-accent)' : 'var(--cc-bg)',
                      borderColor: active ? 'var(--cc-accent)' : 'var(--cc-border)',
                      color: active ? 'var(--cc-accent-fg)' : 'var(--cc-text)',
                    }}
                  >
                    {POMODORO_CONFIG[phase].label} ({POMODORO_CONFIG[phase].minutes}m)
                  </button>
                );
              })}
            </div>
            <p className="text-sm tabular-nums" style={{ color: 'var(--cc-text-muted)' }}>
              Sessions started today: {pomoSessionsDone} · Uses Zen Singing Bowl tone at completion
            </p>
          </div>

          <button
            type="button"
            onClick={handleLaunchPomodoro}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            style={{
              backgroundColor: 'var(--cc-accent)',
              color: 'var(--cc-accent-fg)',
            }}
          >
            <Play className="w-4 h-4" />
            Launch {POMODORO_CONFIG[pomoPhase].minutes}m {POMODORO_CONFIG[pomoPhase].label}
          </button>
        </section>
      )}

      {/* Active Timers Grid */}
      {timers.length === 0 ? (
        <div
          className="p-12 rounded-2xl border text-center"
          style={{
            backgroundColor: 'var(--cc-surface)',
            borderColor: 'var(--cc-border)',
          }}
        >
          <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--cc-text)' }}>
            No active timers
          </h2>
          <p className="mt-1 text-sm" style={{ color: 'var(--cc-text-muted)' }}>
            Pick a quick preset above or set a custom duration to launch one or more countdowns.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {timers.map((timer) => {
            const progress = timer.totalMs > 0 ? Math.max(0, Math.min(1, timer.remainingMs / timer.totalMs)) : 0;
            const radius = 56;
            const circumference = 2 * Math.PI * radius;
            const dashOffset = circumference * (1 - progress);

            const endsAt =
              timer.isRunning && timer.endTimestamp
                ? new Date(timer.endTimestamp).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: !use24Hour,
                  })
                : new Date(now.getTime() + timer.remainingMs).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: !use24Hour,
                  });

            return (
              <div
                key={timer.id}
                className="p-6 rounded-2xl border flex flex-col items-center gap-5"
                style={{
                  backgroundColor: 'var(--cc-surface)',
                  borderColor: timer.completed ? 'var(--cc-accent)' : 'var(--cc-border)',
                }}
              >
                {/* Header */}
                <div className="w-full flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-semibold truncate" style={{ color: 'var(--cc-text)' }}>
                      {timer.label}
                    </h3>
                    <p className="text-xs tabular-nums" style={{ color: 'var(--cc-text-muted)' }}>
                      {timer.completed
                        ? 'Finished'
                        : timer.isRunning
                          ? `Ends at ${endsAt}`
                          : `Paused · ${formatTimerDisplay(timer.totalMs)} total`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteTimer(timer.id)}
                    className="p-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
                    style={{ color: 'var(--cc-text-muted)' }}
                    aria-label={`Delete ${timer.label}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Circular Precision Ring */}
                <div className="relative w-36 h-36 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 132 132" aria-hidden="true">
                    <circle
                      cx="66"
                      cy="66"
                      r={radius}
                      fill="none"
                      stroke="var(--cc-border)"
                      strokeWidth="5"
                    />
                    <circle
                      cx="66"
                      cy="66"
                      r={radius}
                      fill="none"
                      stroke="var(--cc-accent)"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                      style={{ transition: 'stroke-dashoffset 200ms linear' }}
                    />
                  </svg>
                  <span
                    className="absolute font-mono-tabular text-2xl sm:text-3xl font-semibold tracking-tight"
                    style={{ color: 'var(--cc-digit)' }}
                  >
                    {formatTimerDisplay(timer.remainingMs)}
                  </span>
                </div>

                {/* Action Row */}
                <div className="w-full flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleTimer(timer.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    style={{
                      backgroundColor: timer.isRunning ? 'var(--cc-surface-alt)' : 'var(--cc-accent)',
                      color: timer.isRunning ? 'var(--cc-text)' : 'var(--cc-accent-fg)',
                    }}
                  >
                    {timer.isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    {timer.isRunning ? 'Pause' : timer.completed ? 'Restart' : 'Start'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onAddMinute(timer.id)}
                    className="px-3 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    style={{ borderColor: 'var(--cc-border)', color: 'var(--cc-text)' }}
                    title="Add 1 minute"
                  >
                    +1m
                  </button>

                  <button
                    type="button"
                    onClick={() => onResetTimer(timer.id)}
                    className="p-2 rounded-lg border transition-colors cursor-pointer shrink-0"
                    style={{ borderColor: 'var(--cc-border)', color: 'var(--cc-text-muted)' }}
                    aria-label={`Reset ${timer.label}`}
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
