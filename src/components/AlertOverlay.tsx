import React from 'react';
import { BellRing, Timer, RotateCcw, Clock } from 'lucide-react';
import { ActiveAlert } from '../types/clock';

interface AlertOverlayProps {
  alert: ActiveAlert | null;
  onDismiss: () => void;
  onSnooze: () => void;
  onRestartTimer: () => void;
}

export const AlertOverlay: React.FC<AlertOverlayProps> = ({
  alert,
  onDismiss,
  onSnooze,
  onRestartTimer,
}) => {
  if (!alert) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="alert-dialog-title"
    >
      <div
        className="w-full max-w-md rounded-2xl border p-8 text-center flex flex-col items-center gap-5"
        style={{
          backgroundColor: 'var(--cc-surface)',
          borderColor: 'var(--cc-accent)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.35)',
        }}
      >
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center"
          style={{ backgroundColor: 'var(--cc-accent)', color: 'var(--cc-accent-fg)' }}
        >
          {alert.type === 'alarm' ? (
            <BellRing className="w-7 h-7" />
          ) : (
            <Timer className="w-7 h-7" />
          )}
        </div>

        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--cc-accent)' }}>
            {alert.type === 'alarm' ? 'Alarm Ringing' : 'Timer Complete'}
          </p>
          <h2
            id="alert-dialog-title"
            className="mt-1 font-display text-2xl font-semibold"
            style={{ color: 'var(--cc-text)' }}
          >
            {alert.title}
          </h2>
          <p className="mt-1 text-sm font-mono-tabular" style={{ color: 'var(--cc-text-muted)' }}>
            {alert.subtitle}
          </p>
        </div>

        <div className="w-full flex flex-col sm:flex-row items-center gap-3 pt-2">
          {alert.type === 'alarm' && alert.snoozeMinutes && (
            <button
              type="button"
              onClick={onSnooze}
              className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-xl border whitespace-nowrap cursor-pointer"
              style={{ borderColor: 'var(--cc-border)', color: 'var(--cc-text)' }}
            >
              <Clock className="w-4 h-4" />
              Snooze {alert.snoozeMinutes}m
            </button>
          )}

          {alert.type === 'timer' && (
            <button
              type="button"
              onClick={onRestartTimer}
              className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-xl border whitespace-nowrap cursor-pointer"
              style={{ borderColor: 'var(--cc-border)', color: 'var(--cc-text)' }}
            >
              <RotateCcw className="w-4 h-4" />
              Restart Timer
            </button>
          )}

          <button
            type="button"
            onClick={onDismiss}
            className="w-full sm:flex-1 px-5 py-3 text-sm font-semibold rounded-xl whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: 'var(--cc-accent)',
              color: 'var(--cc-accent-fg)',
            }}
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};
