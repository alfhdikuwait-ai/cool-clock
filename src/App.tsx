import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Palette } from 'lucide-react';
import {
  ActiveAlert,
  ActiveTab,
  AlarmItem,
  ClockSettings,
  SoundId,
  StopwatchLap,
  TimerItem,
  WorldCity,
} from './types/clock';
import { applyThemeToRoot, getThemeById } from './data/themes';
import { DEFAULT_WORLD_CITY_IDS, WORLD_CITY_CATALOG } from './data/cities';
import { soundEngine } from './utils/sound';
import { formatAlarmTime, formatClockParts, formatTimerDisplay } from './utils/time';
import { ClockView } from './components/ClockView';
import { AlarmsView } from './components/AlarmsView';
import { TimersView } from './components/TimersView';
import { StopwatchView } from './components/StopwatchView';
import { WorldClockView } from './components/WorldClockView';
import { ThemeDrawer } from './components/ThemeDrawer';
import { AlertOverlay } from './components/AlertOverlay';

const STORAGE_KEYS = {
  settings: 'cool-clock-settings-v1',
  alarms: 'cool-clock-alarms-v1',
  cities: 'cool-clock-cities-v1',
};

const DEFAULT_SETTINGS: ClockSettings = {
  use24Hour: false,
  showSeconds: true,
  showDate: true,
  blinkColon: true,
  displayStyle: 'digital',
  hourlyChime: false,
  themeId: 'braun-ceramic',
};

const DEFAULT_ALARMS: AlarmItem[] = [
  {
    id: 'default-morning',
    hour: 7,
    minute: 0,
    label: 'Morning Wake-Up',
    enabled: false,
    repeatDays: [1, 2, 3, 4, 5],
    sound: 'chime',
    snoozeMinutes: 10,
  },
  {
    id: 'default-focus',
    hour: 9,
    minute: 30,
    label: 'Daily Standup',
    enabled: false,
    repeatDays: [1, 2, 3, 4, 5],
    sound: 'bell',
    snoozeMinutes: 5,
  },
];

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'clock', label: 'Clock' },
  { id: 'alarms', label: 'Alarms' },
  { id: 'timers', label: 'Timers' },
  { id: 'stopwatch', label: 'Stopwatch' },
  { id: 'world', label: 'World' },
];

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('clock');
  const [now, setNow] = useState<Date>(() => new Date());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [themeDrawerOpen, setThemeDrawerOpen] = useState(false);

  const [settings, setSettings] = useState<ClockSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadStorage<Partial<ClockSettings>>(STORAGE_KEYS.settings, {}),
  }));

  const [alarms, setAlarms] = useState<AlarmItem[]>(() =>
    loadStorage<AlarmItem[]>(STORAGE_KEYS.alarms, DEFAULT_ALARMS)
  );

  const [worldCityIds, setWorldCityIds] = useState<string[]>(() =>
    loadStorage<string[]>(STORAGE_KEYS.cities, DEFAULT_WORLD_CITY_IDS)
  );

  const [timers, setTimers] = useState<TimerItem[]>([
    {
      id: 'starter-timer',
      label: 'Quick Focus',
      totalMs: 15 * 60_000,
      remainingMs: 15 * 60_000,
      isRunning: false,
      endTimestamp: null,
      sound: 'bell',
      completed: false,
    },
  ]);

  // Stopwatch state
  const [swElapsedMs, setSwElapsedMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [swLaps, setSwLaps] = useState<StopwatchLap[]>([]);
  const swStartPerfRef = useRef<number | null>(null);
  const swBaseElapsedRef = useRef<number>(0);

  // Active ringing alarm/timer alert
  const [activeAlert, setActiveAlert] = useState<ActiveAlert | null>(null);
  const lastHourlyChimeRef = useRef<string>('');

  // Apply selected theme tokens to root
  const currentTheme = useMemo(() => getThemeById(settings.themeId), [settings.themeId]);

  useEffect(() => {
    applyThemeToRoot(currentTheme);
  }, [currentTheme]);

  // Persist user preferences
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota issues
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.alarms, JSON.stringify(alarms));
    } catch {
      // Ignore storage quota issues
    }
  }, [alarms]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cities, JSON.stringify(worldCityIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [worldCityIds]);

  const triggerAlert = useCallback((alert: ActiveAlert) => {
    setActiveAlert(alert);
    soundEngine.startLoop(alert.sound);
  }, []);

  const dismissAlert = useCallback(() => {
    soundEngine.stopLoop();
    setActiveAlert(null);
  }, []);

  // Main 250ms clock + alarm + timer tick
  useEffect(() => {
    const tick = () => {
      const current = new Date();
      setNow(current);

      // Hourly chime check
      if (
        settings.hourlyChime &&
        current.getMinutes() === 0 &&
        current.getSeconds() === 0
      ) {
        const chimeKey = `${current.getFullYear()}-${current.getMonth()}-${current.getDate()}-${current.getHours()}`;
        if (lastHourlyChimeRef.current !== chimeKey) {
          lastHourlyChimeRef.current = chimeKey;
          soundEngine.playHourlyChime();
        }
      }

      // Check alarms
      const minuteKey = `${current.getFullYear()}-${current.getMonth()}-${current.getDate()}-${current.getHours()}-${current.getMinutes()}`;
      setAlarms((prev) => {
        let changed = false;
        const next = prev.map((alarm) => {
          if (!alarm.enabled) return alarm;
          const matchesTime =
            alarm.hour === current.getHours() &&
            alarm.minute === current.getMinutes() &&
            current.getSeconds() <= 2;
          const matchesDay =
            alarm.repeatDays.length === 0 ||
            alarm.repeatDays.includes(current.getDay());

          if (matchesTime && matchesDay && alarm.lastTriggeredKey !== minuteKey) {
            changed = true;
            const formatted = formatAlarmTime(alarm.hour, alarm.minute, settings.use24Hour);
            triggerAlert({
              id: `alert-${alarm.id}-${Date.now()}`,
              type: 'alarm',
              sourceId: alarm.id,
              title: alarm.label || 'Alarm',
              subtitle: `${formatted.time}${formatted.period ? ` ${formatted.period}` : ''}`,
              sound: alarm.sound,
              snoozeMinutes: alarm.snoozeMinutes,
            });
            return {
              ...alarm,
              enabled: alarm.repeatDays.length > 0 ? true : false,
              lastTriggeredKey: minuteKey,
            };
          }
          return alarm;
        });
        return changed ? next : prev;
      });

      // Check running timers
      const nowMs = Date.now();
      setTimers((prev) => {
        let changed = false;
        const next = prev.map((timer) => {
          if (!timer.isRunning || timer.endTimestamp === null) return timer;
          changed = true;
          const remaining = Math.max(0, timer.endTimestamp - nowMs);
          if (remaining === 0) {
            triggerAlert({
              id: `alert-${timer.id}-${nowMs}`,
              type: 'timer',
              sourceId: timer.id,
              title: timer.label,
              subtitle: `${formatTimerDisplay(timer.totalMs)} countdown finished`,
              sound: timer.sound,
            });
            return {
              ...timer,
              remainingMs: 0,
              isRunning: false,
              endTimestamp: null,
              completed: true,
            };
          }
          return {
            ...timer,
            remainingMs: remaining,
          };
        });
        return changed ? next : prev;
      });
    };

    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [settings.hourlyChime, settings.use24Hour, triggerAlert]);

  // High-precision animation loop for stopwatch
  useEffect(() => {
    if (!swRunning) return;
    let rafId = 0;

    const frame = () => {
      if (swStartPerfRef.current !== null) {
        setSwElapsedMs(swBaseElapsedRef.current + (performance.now() - swStartPerfRef.current));
      }
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [swRunning]);

  // Stopwatch handlers
  const handleStopwatchStartPause = useCallback(() => {
    if (swRunning) {
      const latest =
        swStartPerfRef.current !== null
          ? swBaseElapsedRef.current + (performance.now() - swStartPerfRef.current)
          : swElapsedMs;
      swBaseElapsedRef.current = latest;
      swStartPerfRef.current = null;
      setSwElapsedMs(latest);
      setSwRunning(false);
    } else {
      swStartPerfRef.current = performance.now();
      setSwRunning(true);
    }
  }, [swRunning, swElapsedMs]);

  const handleStopwatchLap = useCallback(() => {
    const currentTotal =
      swRunning && swStartPerfRef.current !== null
        ? swBaseElapsedRef.current + (performance.now() - swStartPerfRef.current)
        : swElapsedMs;
    if (currentTotal <= 0) return;

    setSwLaps((prev) => {
      const prevTotal = prev.length > 0 ? prev[0].totalMs : 0;
      const lapMs = Math.max(0, currentTotal - prevTotal);
      return [{ id: prev.length + 1, lapMs, totalMs: currentTotal }, ...prev];
    });
  }, [swRunning, swElapsedMs]);

  const handleStopwatchReset = useCallback(() => {
    swStartPerfRef.current = null;
    swBaseElapsedRef.current = 0;
    setSwRunning(false);
    setSwElapsedMs(0);
    setSwLaps([]);
  }, []);

  // Fullscreen helper
  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      setIsFullscreen(true);
      document.documentElement.requestFullscreen?.().catch(() => {
        // Fallback: stay in CSS fullscreen layout if iframe blocks browser fullscreen
      });
    } else {
      setIsFullscreen(false);
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Global keyboard shortcuts (ignored when typing in inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape') {
        if (themeDrawerOpen) {
          setThemeDrawerOpen(false);
          return;
        }
        if (isFullscreen) {
          setIsFullscreen(false);
          if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
          }
          return;
        }
      }

      if (activeTab === 'clock' && (e.key === 'f' || e.key === 'F')) {
        e.preventDefault();
        handleToggleFullscreen();
      } else if (activeTab === 'stopwatch') {
        if (e.code === 'Space') {
          e.preventDefault();
          handleStopwatchStartPause();
        } else if (e.key === 'l' || e.key === 'L') {
          e.preventDefault();
          handleStopwatchLap();
        } else if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          handleStopwatchReset();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab,
    isFullscreen,
    themeDrawerOpen,
    handleToggleFullscreen,
    handleStopwatchStartPause,
    handleStopwatchLap,
    handleStopwatchReset,
  ]);

  // Update document title dynamically when timer/stopwatch is active
  useEffect(() => {
    const runningTimer = timers.find((t) => t.isRunning);
    if (runningTimer) {
      document.title = `${formatTimerDisplay(runningTimer.remainingMs)} · ${runningTimer.label} — Cool Clock`;
      return;
    }
    const parts = formatClockParts(now, settings.use24Hour);
    document.title = `${parts.hours}:${parts.minutes}${parts.period ? ` ${parts.period}` : ''} — Cool Clock`;
  }, [now, settings.use24Hour, timers]);

  // Alarm handlers
  const handleAddAlarm = (alarm: Omit<AlarmItem, 'id'>) => {
    setAlarms((prev) => [...prev, { ...alarm, id: `alarm-${Date.now()}` }]);
  };

  const handleUpdateAlarm = (id: string, partial: Partial<AlarmItem>) => {
    setAlarms((prev) => prev.map((a) => (a.id === id ? { ...a, ...partial } : a)));
  };

  const handleDeleteAlarm = (id: string) => {
    setAlarms((prev) => prev.filter((a) => a.id !== id));
  };

  const handleTriggerTestAlarm = (alarm: AlarmItem) => {
    const formatted = formatAlarmTime(alarm.hour, alarm.minute, settings.use24Hour);
    triggerAlert({
      id: `test-${alarm.id}-${Date.now()}`,
      type: 'alarm',
      sourceId: alarm.id,
      title: alarm.label || 'Test Alarm',
      subtitle: `${formatted.time}${formatted.period ? ` ${formatted.period}` : ''} (Preview)`,
      sound: alarm.sound,
      snoozeMinutes: alarm.snoozeMinutes,
    });
  };

  const handleSnoozeAlert = () => {
    if (!activeAlert || activeAlert.type !== 'alarm') {
      dismissAlert();
      return;
    }
    const mins = activeAlert.snoozeMinutes ?? 10;
    const snoozeTime = new Date(Date.now() + mins * 60_000);
    setAlarms((prev) => [
      ...prev,
      {
        id: `snooze-${Date.now()}`,
        hour: snoozeTime.getHours(),
        minute: snoozeTime.getMinutes(),
        label: `${activeAlert.title} (Snoozed)`,
        enabled: true,
        repeatDays: [],
        sound: activeAlert.sound,
        snoozeMinutes: mins,
      },
    ]);
    dismissAlert();
  };

  // Timer handlers
  const handleCreateTimer = (label: string, totalMs: number, sound: SoundId, autoStart = true) => {
    const nowMs = Date.now();
    const newTimer: TimerItem = {
      id: `timer-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      totalMs,
      remainingMs: totalMs,
      isRunning: autoStart,
      endTimestamp: autoStart ? nowMs + totalMs : null,
      sound,
      completed: false,
    };
    setTimers((prev) => [newTimer, ...prev]);
  };

  const handleToggleTimer = (id: string) => {
    const nowMs = Date.now();
    setTimers((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        if (t.isRunning) {
          const rem = t.endTimestamp ? Math.max(0, t.endTimestamp - nowMs) : t.remainingMs;
          return { ...t, isRunning: false, endTimestamp: null, remainingMs: rem };
        }
        const startFrom = t.completed || t.remainingMs <= 0 ? t.totalMs : t.remainingMs;
        return {
          ...t,
          remainingMs: startFrom,
          isRunning: true,
          endTimestamp: nowMs + startFrom,
          completed: false,
        };
      })
    );
  };

  const handleResetTimer = (id: string) => {
    setTimers((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, remainingMs: t.totalMs, isRunning: false, endTimestamp: null, completed: false }
          : t
      )
    );
  };

  const handleAddMinute = (id: string) => {
    const nowMs = Date.now();
    setTimers((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextTotal = t.totalMs + 60_000;
        const currentRem = t.isRunning && t.endTimestamp ? Math.max(0, t.endTimestamp - nowMs) : t.remainingMs;
        const nextRem = currentRem + 60_000;
        return {
          ...t,
          totalMs: nextTotal,
          remainingMs: nextRem,
          endTimestamp: t.isRunning ? nowMs + nextRem : null,
          completed: false,
        };
      })
    );
  };

  const handleDeleteTimer = (id: string) => {
    setTimers((prev) => prev.filter((t) => t.id !== id));
  };

  const handleRestartAlertTimer = () => {
    if (activeAlert?.type === 'timer') {
      const nowMs = Date.now();
      setTimers((prev) =>
        prev.map((t) =>
          t.id === activeAlert.sourceId
            ? {
                ...t,
                remainingMs: t.totalMs,
                isRunning: true,
                endTimestamp: nowMs + t.totalMs,
                completed: false,
              }
            : t
        )
      );
    }
    dismissAlert();
  };

  // World cities
  const worldCities = useMemo(
    () =>
      worldCityIds
        .map((id) => WORLD_CITY_CATALOG.find((c) => c.id === id))
        .filter((c): c is WorldCity => Boolean(c)),
    [worldCityIds]
  );

  const handleAddCity = (city: WorldCity) => {
    setWorldCityIds((prev) => (prev.includes(city.id) ? prev : [...prev, city.id]));
  };

  const handleRemoveCity = (id: string) => {
    setWorldCityIds((prev) => prev.filter((item) => item !== id));
  };

  const sampleParts = formatClockParts(now, settings.use24Hour);
  const sampleTime = `${sampleParts.hours}:${sampleParts.minutes}`;

  return (
    <div
      className="min-h-screen flex flex-col transition-colors"
      style={{ backgroundColor: 'var(--cc-bg)', color: 'var(--cc-text)' }}
    >
      {/* Top Navigation Bar — Strict 3-zone contract */}
      {!isFullscreen && (
        <header
          className="sticky top-0 z-30 border-b backdrop-blur-sm"
          style={{
            backgroundColor: 'var(--cc-bg)',
            borderColor: 'var(--cc-border)',
          }}
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Single text wordmark */}
            <button
              type="button"
              onClick={() => setActiveTab('clock')}
              className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
              style={{ color: 'var(--cc-text)' }}
            >
              Cool Clock
            </button>

            {/* Zone 2: 5 concise single-line nav links */}
            <nav
              className="hidden md:flex items-center gap-7 text-sm font-medium"
              aria-label="Primary navigation"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className="relative py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    style={{
                      color: isActive ? 'var(--cc-text)' : 'var(--cc-text-muted)',
                    }}
                  >
                    {item.label}
                    {isActive && (
                      <span
                        className="absolute inset-x-0 -bottom-[13px] h-[2px]"
                        style={{ backgroundColor: 'var(--cc-accent)' }}
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: 1 primary action */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => setThemeDrawerOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: 'var(--cc-accent)',
                  color: 'var(--cc-accent-fg)',
                }}
              >
                <Palette className="w-4 h-4" />
                Themes
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Content Stage */}
      <main
        className={
          isFullscreen
            ? 'flex-1 w-full flex items-center justify-center'
            : 'flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 pb-24 md:pb-12'
        }
      >
        {activeTab === 'clock' && (
          <ClockView
            now={now}
            settings={settings}
            onUpdateSettings={(partial) =>
              setSettings((prev) => ({ ...prev, ...partial }))
            }
            isFullscreen={isFullscreen}
            onToggleFullscreen={handleToggleFullscreen}
            alarms={alarms}
            timers={timers}
            worldCities={worldCities}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'alarms' && (
          <AlarmsView
            now={now}
            use24Hour={settings.use24Hour}
            alarms={alarms}
            onAddAlarm={handleAddAlarm}
            onUpdateAlarm={handleUpdateAlarm}
            onDeleteAlarm={handleDeleteAlarm}
            onTriggerTestAlarm={handleTriggerTestAlarm}
          />
        )}

        {activeTab === 'timers' && (
          <TimersView
            now={now}
            use24Hour={settings.use24Hour}
            timers={timers}
            onCreateTimer={handleCreateTimer}
            onToggleTimer={handleToggleTimer}
            onResetTimer={handleResetTimer}
            onAddMinute={handleAddMinute}
            onDeleteTimer={handleDeleteTimer}
          />
        )}

        {activeTab === 'stopwatch' && (
          <StopwatchView
            elapsedMs={swElapsedMs}
            isRunning={swRunning}
            laps={swLaps}
            onStartPause={handleStopwatchStartPause}
            onLap={handleStopwatchLap}
            onReset={handleStopwatchReset}
          />
        )}

        {activeTab === 'world' && (
          <WorldClockView
            now={now}
            use24Hour={settings.use24Hour}
            cities={worldCities}
            onAddCity={handleAddCity}
            onRemoveCity={handleRemoveCity}
          />
        )}
      </main>

      {/* Quiet Footer (Desktop) */}
      {!isFullscreen && (
        <footer
          className="hidden md:block border-t"
          style={{ borderColor: 'var(--cc-border)' }}
        >
          <div
            className="max-w-6xl mx-auto px-6 lg:px-8 py-5 flex items-center justify-between text-xs"
            style={{ color: 'var(--cc-text-muted)' }}
          >
            <span>Cool Clock · Theme: {currentTheme.name}</span>
            <button
              type="button"
              onClick={() => setThemeDrawerOpen(true)}
              className="hover:underline cursor-pointer"
              style={{ color: 'var(--cc-text-muted)' }}
            >
              Switch among 12 themes
            </button>
          </div>
        </footer>
      )}

      {/* Compact Mobile Bottom Nav */}
      {!isFullscreen && (
        <nav
          className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t h-14 px-2 flex items-center justify-around"
          style={{
            backgroundColor: 'var(--cc-surface)',
            borderColor: 'var(--cc-border)',
          }}
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className="px-2.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  color: isActive ? 'var(--cc-accent)' : 'var(--cc-text-muted)',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}

      {/* Theme Studio Slide-Over */}
      <ThemeDrawer
        isOpen={themeDrawerOpen}
        onClose={() => setThemeDrawerOpen(false)}
        activeThemeId={settings.themeId}
        onSelectTheme={(themeId) =>
          setSettings((prev) => ({ ...prev, themeId }))
        }
        sampleTime={sampleTime}
      />

      {/* Ringing Alarm / Finished Timer Overlay */}
      <AlertOverlay
        alert={activeAlert}
        onDismiss={dismissAlert}
        onSnooze={handleSnoozeAlert}
        onRestartTimer={handleRestartAlertTimer}
      />
    </div>
  );
}
