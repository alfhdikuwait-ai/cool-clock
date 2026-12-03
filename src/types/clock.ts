export type ActiveTab = 'clock' | 'alarms' | 'timers' | 'stopwatch' | 'world';

export type ClockDisplayStyle = 'digital' | 'flip' | 'segment';

export type SoundId = 'chime' | 'digital' | 'bell' | 'pulse' | 'radar' | 'zen';

export interface ClockTheme {
  id: string;
  name: string;
  category: 'light' | 'dark';
  description: string;
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentFg: string;
  digit: string;
  digitGlow: string;
  flapBg: string;
  flapText: string;
  flapLine: string;
  danger: string;
  success: string;
}

export interface ClockSettings {
  use24Hour: boolean;
  showSeconds: boolean;
  showDate: boolean;
  blinkColon: boolean;
  displayStyle: ClockDisplayStyle;
  hourlyChime: boolean;
  themeId: string;
}

export interface AlarmItem {
  id: string;
  hour: number; // 0-23
  minute: number; // 0-59
  label: string;
  enabled: boolean;
  repeatDays: number[]; // 0 = Sun ... 6 = Sat. Empty = Once
  sound: SoundId;
  snoozeMinutes: number;
  lastTriggeredKey?: string;
}

export interface TimerItem {
  id: string;
  label: string;
  totalMs: number;
  remainingMs: number;
  isRunning: boolean;
  endTimestamp: number | null;
  sound: SoundId;
  completed: boolean;
}

export interface StopwatchLap {
  id: number;
  lapMs: number;
  totalMs: number;
}

export interface WorldCity {
  id: string;
  city: string;
  country: string;
  timezone: string;
}

export interface ActiveAlert {
  id: string;
  type: 'alarm' | 'timer';
  sourceId: string;
  title: string;
  subtitle: string;
  sound: SoundId;
  snoozeMinutes?: number;
}
