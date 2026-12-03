import React, { useMemo } from 'react';
import { Play, Pause, Flag, RotateCcw, Download } from 'lucide-react';
import { StopwatchLap } from '../types/clock';
import {
  exportLapsToCsv,
  formatStopwatchInline,
  formatStopwatchParts,
} from '../utils/time';

interface StopwatchViewProps {
  elapsedMs: number;
  isRunning: boolean;
  laps: StopwatchLap[];
  onStartPause: () => void;
  onLap: () => void;
  onReset: () => void;
}

export const StopwatchView: React.FC<StopwatchViewProps> = ({
  elapsedMs,
  isRunning,
  laps,
  onStartPause,
  onLap,
  onReset,
}) => {
  const { hours, minutes, seconds, centiseconds } = formatStopwatchParts(elapsedMs);
  const showHours = Number(hours) > 0;

  const stats = useMemo(() => {
    if (laps.length === 0) return null;
    let fastest = laps[0];
    let slowest = laps[0];
    let sum = 0;

    for (const lap of laps) {
      sum += lap.lapMs;
      if (lap.lapMs < fastest.lapMs) fastest = lap;
      if (lap.lapMs > slowest.lapMs) slowest = lap;
    }

    return {
      fastestId: laps.length >= 2 ? fastest.id : null,
      slowestId: laps.length >= 2 ? slowest.id : null,
      fastestMs: fastest.lapMs,
      slowestMs: slowest.lapMs,
      averageMs: sum / laps.length,
    };
  }, [laps]);

  const currentLapMs = laps.length > 0 ? Math.max(0, elapsedMs - laps[0].totalMs) : elapsedMs;

  return (
    <div className="w-full flex flex-col gap-8">
      {/* Main Chronometer Stage */}
      <section
        className="p-8 sm:p-12 md:p-16 rounded-2xl border flex flex-col items-center text-center gap-8"
        style={{
          backgroundColor: 'var(--cc-surface)',
          borderColor: 'var(--cc-border)',
        }}
      >
        {/* Digits */}
        <div className="flex flex-col items-center gap-2">
          <div
            className="font-mono-tabular font-semibold leading-none tracking-tight select-none inline-flex items-baseline digit-glow text-[3.5rem] sm:text-[5.75rem] md:text-[7.5rem]"
            style={{ color: 'var(--cc-digit)' }}
          >
            {showHours && (
              <>
                <span>{hours}</span>
                <span className="mx-1 opacity-70">:</span>
              </>
            )}
            <span>{minutes}</span>
            <span className="mx-1 opacity-70">:</span>
            <span>{seconds}</span>
            <span
              className="text-[2rem] sm:text-[3.25rem] md:text-[4.25rem] ml-1"
              style={{ color: 'var(--cc-accent)' }}
            >
              .{centiseconds}
            </span>
          </div>

          {laps.length > 0 && (
            <p className="text-sm font-mono-tabular" style={{ color: 'var(--cc-text-muted)' }}>
              Current lap {laps.length + 1}: {formatStopwatchInline(currentLapMs)}
            </p>
          )}
        </div>

        {/* Primary Chronometer Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onStartPause}
            className="min-w-[140px] inline-flex items-center justify-center gap-2 px-6 py-3 text-base font-medium rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: isRunning ? 'var(--cc-surface-alt)' : 'var(--cc-accent)',
              color: isRunning ? 'var(--cc-text)' : 'var(--cc-accent-fg)',
            }}
          >
            {isRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            {isRunning ? 'Pause' : elapsedMs > 0 ? 'Resume' : 'Start'}
          </button>

          <button
            type="button"
            onClick={onLap}
            disabled={!isRunning && elapsedMs === 0}
            className="min-w-[120px] inline-flex items-center justify-center gap-2 px-5 py-3 text-base font-medium rounded-xl border transition-opacity whitespace-nowrap cursor-pointer disabled:opacity-40"
            style={{
              borderColor: 'var(--cc-border)',
              color: 'var(--cc-text)',
            }}
          >
            <Flag className="w-4 h-4" />
            Lap
          </button>

          <button
            type="button"
            onClick={onReset}
            disabled={elapsedMs === 0 && laps.length === 0}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-base font-medium rounded-xl border transition-opacity whitespace-nowrap cursor-pointer disabled:opacity-40"
            style={{
              borderColor: 'var(--cc-border)',
              color: 'var(--cc-text-muted)',
            }}
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>

        <p className="text-xs" style={{ color: 'var(--cc-text-muted)' }}>
          Keyboard shortcuts: Space to Start/Pause · L to Record Lap · R to Reset
        </p>
      </section>

      {/* Lap Statistics & Table */}
      {laps.length > 0 && stats && (
        <section className="flex flex-col gap-6">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div
              className="p-4 rounded-xl border"
              style={{ backgroundColor: 'var(--cc-surface)', borderColor: 'var(--cc-border)' }}
            >
              <span className="text-xs font-medium" style={{ color: 'var(--cc-text-muted)' }}>
                Total Laps
              </span>
              <p className="mt-1 font-mono-tabular text-xl font-semibold" style={{ color: 'var(--cc-text)' }}>
                {laps.length}
              </p>
            </div>
            <div
              className="p-4 rounded-xl border"
              style={{ backgroundColor: 'var(--cc-surface)', borderColor: 'var(--cc-border)' }}
            >
              <span className="text-xs font-medium" style={{ color: 'var(--cc-text-muted)' }}>
                Average Lap
              </span>
              <p className="mt-1 font-mono-tabular text-xl font-semibold" style={{ color: 'var(--cc-text)' }}>
                {formatStopwatchInline(stats.averageMs)}
              </p>
            </div>
            <div
              className="p-4 rounded-xl border"
              style={{ backgroundColor: 'var(--cc-surface)', borderColor: 'var(--cc-border)' }}
            >
              <span className="text-xs font-medium" style={{ color: 'var(--cc-success)' }}>
                Fastest Lap
              </span>
              <p className="mt-1 font-mono-tabular text-xl font-semibold" style={{ color: 'var(--cc-text)' }}>
                {formatStopwatchInline(stats.fastestMs)}
              </p>
            </div>
            <div
              className="p-4 rounded-xl border"
              style={{ backgroundColor: 'var(--cc-surface)', borderColor: 'var(--cc-border)' }}
            >
              <span className="text-xs font-medium" style={{ color: 'var(--cc-danger)' }}>
                Slowest Lap
              </span>
              <p className="mt-1 font-mono-tabular text-xl font-semibold" style={{ color: 'var(--cc-text)' }}>
                {formatStopwatchInline(stats.slowestMs)}
              </p>
            </div>
          </div>

          {/* Recorded Laps Table */}
          <div
            className="rounded-2xl border overflow-hidden"
            style={{ backgroundColor: 'var(--cc-surface)', borderColor: 'var(--cc-border)' }}
          >
            <div
              className="px-6 py-4 border-b flex items-center justify-between gap-4"
              style={{ borderColor: 'var(--cc-border)' }}
            >
              <h2 className="font-display text-base font-semibold" style={{ color: 'var(--cc-text)' }}>
                Recorded Laps
              </h2>
              <button
                type="button"
                onClick={() => exportLapsToCsv(laps)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer"
                style={{ borderColor: 'var(--cc-border)', color: 'var(--cc-text)' }}
              >
                <Download className="w-3.5 h-3.5" />
                Download CSV
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className="border-b text-xs font-medium"
                    style={{ borderColor: 'var(--cc-border)', color: 'var(--cc-text-muted)' }}
                  >
                    <th className="py-3 px-6">Lap</th>
                    <th className="py-3 px-6">Note</th>
                    <th className="py-3 px-6 text-right">Split Time</th>
                    <th className="py-3 px-6 text-right">Total Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-sm" style={{ borderColor: 'var(--cc-border)' }}>
                  {laps.map((lap) => {
                    const isFastest = lap.id === stats.fastestId;
                    const isSlowest = lap.id === stats.slowestId;

                    return (
                      <tr key={lap.id} style={{ borderColor: 'var(--cc-border)' }}>
                        <td className="py-3.5 px-6 font-mono-tabular font-medium" style={{ color: 'var(--cc-text)' }}>
                          Lap {lap.id}
                        </td>
                        <td className="py-3.5 px-6 text-xs font-medium">
                          {isFastest && (
                            <span style={{ color: 'var(--cc-success)' }}>Fastest</span>
                          )}
                          {isSlowest && (
                            <span style={{ color: 'var(--cc-danger)' }}>Slowest</span>
                          )}
                          {!isFastest && !isSlowest && (
                            <span style={{ color: 'var(--cc-text-muted)' }}>—</span>
                          )}
                        </td>
                        <td
                          className="py-3.5 px-6 text-right font-mono-tabular font-semibold"
                          style={{
                            color: isFastest
                              ? 'var(--cc-success)'
                              : isSlowest
                                ? 'var(--cc-danger)'
                                : 'var(--cc-text)',
                          }}
                        >
                          {formatStopwatchInline(lap.lapMs)}
                        </td>
                        <td
                          className="py-3.5 px-6 text-right font-mono-tabular"
                          style={{ color: 'var(--cc-text-muted)' }}
                        >
                          {formatStopwatchInline(lap.totalMs)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
