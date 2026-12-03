import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import { CLOCK_THEMES } from '../data/themes';
import { ClockTheme } from '../types/clock';

interface ThemeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeThemeId: string;
  onSelectTheme: (themeId: string) => void;
  sampleTime: string;
}

export const ThemeDrawer: React.FC<ThemeDrawerProps> = ({
  isOpen,
  onClose,
  activeThemeId,
  onSelectTheme,
  sampleTime,
}) => {
  const [filter, setFilter] = useState<'all' | 'light' | 'dark'>('all');

  if (!isOpen) return null;

  const visibleThemes = CLOCK_THEMES.filter((t) =>
    filter === 'all' ? true : t.category === filter
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Theme Studio"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/45 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside
        className="relative z-10 w-full max-w-md h-full border-l flex flex-col overflow-hidden"
        style={{
          backgroundColor: 'var(--cc-bg)',
          borderColor: 'var(--cc-border)',
          color: 'var(--cc-text)',
        }}
      >
        {/* Header */}
        <div
          className="px-6 py-5 border-b flex items-center justify-between gap-4 shrink-0"
          style={{ borderColor: 'var(--cc-border)', backgroundColor: 'var(--cc-surface)' }}
        >
          <div>
            <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--cc-text)' }}>
              Theme Studio
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--cc-text-muted)' }}>
              {CLOCK_THEMES.length} calibrated light & dark surfaces
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border cursor-pointer"
            style={{ borderColor: 'var(--cc-border)', color: 'var(--cc-text)' }}
            aria-label="Close Theme Studio"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-6 pt-4 pb-3 shrink-0">
          <div
            className="inline-flex items-center p-1 rounded-lg w-full"
            style={{ backgroundColor: 'var(--cc-surface-alt)' }}
            role="group"
            aria-label="Filter themes by brightness"
          >
            {(['all', 'light', 'dark'] as const).map((cat) => {
              const active = filter === cat;
              const count =
                cat === 'all'
                  ? CLOCK_THEMES.length
                  : CLOCK_THEMES.filter((t) => t.category === cat).length;

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className="flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--cc-surface)',
                          color: 'var(--cc-text)',
                          boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                        }
                      : { color: 'var(--cc-text-muted)' }
                  }
                >
                  {cat === 'all' ? 'All' : cat === 'light' ? 'Light' : 'Dark'} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Theme Grid */}
        <div className="flex-1 overflow-y-auto px-6 pb-8 pt-1 flex flex-col gap-3">
          {visibleThemes.map((theme: ClockTheme) => {
            const isActive = theme.id === activeThemeId;

            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => onSelectTheme(theme.id)}
                className="w-full text-left p-4 rounded-xl border transition-all cursor-pointer flex items-center gap-4"
                style={{
                  backgroundColor: 'var(--cc-surface)',
                  borderColor: isActive ? 'var(--cc-accent)' : 'var(--cc-border)',
                  boxShadow: isActive ? '0 0 0 1px var(--cc-accent)' : 'none',
                }}
              >
                {/* Authentic Live Mini Clock Swatch */}
                <div
                  className="w-24 h-16 rounded-lg border shrink-0 flex flex-col items-center justify-center relative overflow-hidden"
                  style={{
                    backgroundColor: theme.bg,
                    borderColor: theme.border,
                  }}
                >
                  <span
                    className="font-mono-tabular text-base font-semibold tracking-tight"
                    style={{
                      color: theme.digit,
                      textShadow: theme.digitGlow,
                    }}
                  >
                    {sampleTime}
                  </span>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <span
                      className="w-4 h-1 rounded-full"
                      style={{ backgroundColor: theme.accent }}
                    />
                    <span
                      className="w-2.5 h-1 rounded-full"
                      style={{ backgroundColor: theme.textMuted }}
                    />
                  </div>
                </div>

                {/* Theme Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-display text-sm font-semibold truncate"
                      style={{ color: 'var(--cc-text)' }}
                    >
                      {theme.name}
                    </span>
                    {isActive && (
                      <Check
                        className="w-4 h-4 shrink-0"
                        style={{ color: 'var(--cc-accent)' }}
                      />
                    )}
                  </div>
                  <p
                    className="mt-0.5 text-xs leading-relaxed line-clamp-2"
                    style={{ color: 'var(--cc-text-muted)' }}
                  >
                    {theme.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
};
