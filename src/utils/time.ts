import { AlarmItem, StopwatchLap } from '../types/clock';

export const DAY_SHORT_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function pad2(num: number): string {
  return String(Math.floor(Math.abs(num))).padStart(2, '0');
}

export function formatClockParts(date: Date, use24Hour: boolean): {
  hours: string;
  minutes: string;
  seconds: string;
  period: string;
} {
  const rawHour = date.getHours();
  const period = rawHour >= 12 ? 'PM' : 'AM';
  const displayHour = use24Hour ? rawHour : rawHour % 12 || 12;

  return {
    hours: pad2(displayHour),
    minutes: pad2(date.getMinutes()),
    seconds: pad2(date.getSeconds()),
    period: use24Hour ? '' : period,
  };
}

export function formatAlarmTime(hour: number, minute: number, use24Hour: boolean): {
  time: string;
  period: string;
} {
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = use24Hour ? hour : hour % 12 || 12;
  return {
    time: `${pad2(displayHour)}:${pad2(minute)}`,
    period: use24Hour ? '' : period,
  };
}

export function formatRepeatSummary(days: number[]): string {
  if (days.length === 0) return 'Once';
  if (days.length === 7) return 'Every day';
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.length === 5 && sorted.join(',') === '1,2,3,4,5') return 'Weekdays';
  if (sorted.length === 2 && sorted.join(',') === '0,6') return 'Weekends';
  return sorted.map((d) => DAY_SHORT_LABELS[d]).join(', ');
}

export function getNextAlarmOccurrence(alarm: AlarmItem, now: Date): Date | null {
  if (!alarm.enabled) return null;

  for (let offset = 0; offset <= 7; offset += 1) {
    const candidate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
      alarm.hour,
      alarm.minute,
      0,
      0
    );

    if (candidate.getTime() <= now.getTime()) continue;

    if (alarm.repeatDays.length === 0) {
      return candidate;
    }

    if (alarm.repeatDays.includes(candidate.getDay())) {
      return candidate;
    }
  }
  return null;
}

export function formatCountdownShort(diffMs: number): string {
  if (diffMs <= 0) return 'now';
  const totalMinutes = Math.ceil(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    return `${days}d ${hours}h`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

export function formatTimerDisplay(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalSeconds = Math.ceil(clamped / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  }
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

export function formatStopwatchParts(ms: number): {
  hours: string;
  minutes: string;
  seconds: string;
  centiseconds: string;
} {
  const clamped = Math.max(0, Math.floor(ms));
  const hours = Math.floor(clamped / 3600000);
  const minutes = Math.floor((clamped % 3600000) / 60000);
  const seconds = Math.floor((clamped % 60000) / 1000);
  const centiseconds = Math.floor((clamped % 1000) / 10);

  return {
    hours: pad2(hours),
    minutes: pad2(minutes),
    seconds: pad2(seconds),
    centiseconds: pad2(centiseconds),
  };
}

export function formatStopwatchInline(ms: number): string {
  const { hours, minutes, seconds, centiseconds } = formatStopwatchParts(ms);
  return Number(hours) > 0
    ? `${hours}:${minutes}:${seconds}.${centiseconds}`
    : `${minutes}:${seconds}.${centiseconds}`;
}

export function getDayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / 86400000);
}

export function getISOWeekNumber(date: Date): number {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  return Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function getLocalTimezoneInfo(date: Date): { zone: string; offset: string } {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time';
  const offsetMin = -date.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const absMin = Math.abs(offsetMin);
  const hrs = Math.floor(absMin / 60);
  const mins = absMin % 60;
  const offset = mins === 0 ? `UTC${sign}${hrs}` : `UTC${sign}${hrs}:${pad2(mins)}`;
  return { zone: zone.replace(/_/g, ' '), offset };
}

export function exportLapsToCsv(laps: StopwatchLap[]): void {
  const header = 'Lap,Split Time,Cumulative Time\n';
  const rows = [...laps]
    .reverse()
    .map((lap) => `${lap.id},${formatStopwatchInline(lap.lapMs)},${formatStopwatchInline(lap.totalMs)}`)
    .join('\n');

  const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `cool-clock-laps-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
