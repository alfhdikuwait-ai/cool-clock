import React, { useState } from 'react';
import { Plus, Trash2, Volume2, Edit3, Check, X, Bell } from 'lucide-react';
import { AlarmItem, SoundId } from '../types/clock';
import { SOUND_OPTIONS, soundEngine } from '../utils/sound';
import {
  DAY_SHORT_LABELS,
  formatAlarmTime,
  formatCountdownShort,
  formatRepeatSummary,
  getNextAlarmOccurrence,
  pad2,
} from '../utils/time';

interface AlarmsViewProps {
  now: Date;
  use24Hour: boolean;
  alarms: AlarmItem[];
  onAddAlarm: (alarm: Omit<AlarmItem, 'id'>) => void;
  onUpdateAlarm: (id: string, partial: Partial<AlarmItem>) => void;
  onDeleteAlarm: (id: string) => void;
  onTriggerTestAlarm: (alarm: AlarmItem) => void;
}

const SNOOZE_OPTIONS = [5, 10, 15, 20];

export const AlarmsView: React.FC<AlarmsViewProps> = ({
  now,
  use24Hour,
  alarms,
  onAddAlarm,
  onUpdateAlarm,
  onDeleteAlarm,
  onTriggerTestAlarm,
}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [hour, setHour] = useState(7);
  const [minute, setMinute] = useState(30);
  const [label, setLabel] = useState('');
  const [repeatDays, setRepeatDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [sound, setSound] = useState<SoundId>('chime');
  const [snoozeMinutes, setSnoozeMinutes] = useState(10);

  const openCreateForm = () => {
    const nextHour = (now.getHours() + 1) % 24;
    setEditingId(null);
    setHour(nextHour);
    setMinute(0);
    setLabel('');
    setRepeatDays([]);
    setSound('chime');
    setSnoozeMinutes(10);
    setIsFormOpen(true);
  };

  const openEditForm = (alarm: AlarmItem) => {
    setEditingId(alarm.id);
    setHour(alarm.hour);
    setMinute(alarm.minute);
    setLabel(alarm.label);
    setRepeatDays([...alarm.repeatDays]);
    setSound(alarm.sound);
    setSnoozeMinutes(alarm.snoozeMinutes);
    setIsFormOpen(true);
  };

  const toggleDay = (dayIndex: number) => {
    setRepeatDays((prev) =>
      prev.includes(dayIndex)
        ? prev.filter((d) => d !== dayIndex)
        : [...prev, dayIndex].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedLabel = label.trim() || 'Alarm';

    if (editingId) {
      onUpdateAlarm(editingId, {
        hour,
        minute,
        label: cleanedLabel,
        repeatDays,
        sound,
        snoozeMinutes,
        enabled: true,
        lastTriggeredKey: undefined,
      });
    } else {
      onAddAlarm({
        hour,
        minute,
        label: cleanedLabel,
        enabled: true,
        repeatDays,
        sound,
        snoozeMinutes,
      });
    }
    setIsFormOpen(false);
    setEditingId(null);
  };

  const sortedAlarms = [...alarms].sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute));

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

  return (
    <div className="w-full flex flex-col gap-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight" style={{ color: 'var(--cc-text)' }}>
            Alarms
          </h1>
          <p className="mt-1 text-sm tabular-nums" style={{ color: 'var(--cc-text-muted)' }}>
            {nextAlarmInfo ? (
              <>
                Next alarm in {formatCountdownShort(nextAlarmInfo.date.getTime() - now.getTime())} ·{' '}
                {formatAlarmTime(nextAlarmInfo.alarm.hour, nextAlarmInfo.alarm.minute, use24Hour).time}{' '}
                {formatAlarmTime(nextAlarmInfo.alarm.hour, nextAlarmInfo.alarm.minute, use24Hour).period}{' '}
                ({nextAlarmInfo.alarm.label})
              </>
            ) : (
              'No active alarms scheduled'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={isFormOpen ? () => setIsFormOpen(false) : openCreateForm}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            backgroundColor: isFormOpen ? 'var(--cc-surface-alt)' : 'var(--cc-accent)',
            color: isFormOpen ? 'var(--cc-text)' : 'var(--cc-accent-fg)',
          }}
        >
          {isFormOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {isFormOpen ? 'Close Editor' : 'New Alarm'}
        </button>
      </div>

      {/* Create / Edit Alarm Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="p-6 sm:p-8 rounded-2xl border flex flex-col gap-6"
          style={{
            backgroundColor: 'var(--cc-surface)',
            borderColor: 'var(--cc-border)',
          }}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--cc-text)' }}>
              {editingId ? 'Edit Alarm' : 'Create Alarm'}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Time Selection */}
            <div className="flex flex-col gap-3">
              <label className="text-sm font-medium" style={{ color: 'var(--cc-text-muted)' }}>
                Time
              </label>
              <div className="flex items-center gap-3">
                <select
                  aria-label="Alarm hour"
                  value={hour}
                  onChange={(e) => setHour(Number(e.target.value))}
                  className="font-mono-tabular text-2xl sm:text-3xl font-semibold px-4 py-3 rounded-xl border cursor-pointer"
                  style={{
                    backgroundColor: 'var(--cc-bg)',
                    borderColor: 'var(--cc-border)',
                    color: 'var(--cc-text)',
                  }}
                >
                  {Array.from({ length: 24 }, (_, h) => {
                    const disp = formatAlarmTime(h, 0, use24Hour);
                    return (
                      <option key={h} value={h}>
                        {use24Hour ? pad2(h) : `${disp.time.split(':')[0]} ${disp.period}`}
                      </option>
                    );
                  })}
                </select>
                <span className="font-mono-tabular text-2xl font-bold" style={{ color: 'var(--cc-text-muted)' }}>
                  :
                </span>
                <select
                  aria-label="Alarm minute"
                  value={minute}
                  onChange={(e) => setMinute(Number(e.target.value))}
                  className="font-mono-tabular text-2xl sm:text-3xl font-semibold px-4 py-3 rounded-xl border cursor-pointer"
                  style={{
                    backgroundColor: 'var(--cc-bg)',
                    borderColor: 'var(--cc-border)',
                    color: 'var(--cc-text)',
                  }}
                >
                  {Array.from({ length: 60 }, (_, m) => (
                    <option key={m} value={m}>
                      {pad2(m)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Label Input */}
            <div className="flex flex-col gap-3">
              <label htmlFor="alarm-label" className="text-sm font-medium" style={{ color: 'var(--cc-text-muted)' }}>
                Label
              </label>
              <input
                id="alarm-label"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Morning wake-up, Team standup, Medication..."
                maxLength={48}
                className="w-full px-4 py-3.5 text-base rounded-xl border"
                style={{
                  backgroundColor: 'var(--cc-bg)',
                  borderColor: 'var(--cc-border)',
                  color: 'var(--cc-text)',
                }}
              />
            </div>
          </div>

          {/* Repeat Schedule */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium" style={{ color: 'var(--cc-text-muted)' }}>
                Repeat ({formatRepeatSummary(repeatDays)})
              </span>
              <div className="flex items-center gap-3 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setRepeatDays([1, 2, 3, 4, 5])}
                  className="hover:underline cursor-pointer"
                  style={{ color: 'var(--cc-accent)' }}
                >
                  Weekdays
                </button>
                <button
                  type="button"
                  onClick={() => setRepeatDays([0, 6])}
                  className="hover:underline cursor-pointer"
                  style={{ color: 'var(--cc-accent)' }}
                >
                  Weekends
                </button>
                <button
                  type="button"
                  onClick={() => setRepeatDays([0, 1, 2, 3, 4, 5, 6])}
                  className="hover:underline cursor-pointer"
                  style={{ color: 'var(--cc-accent)' }}
                >
                  Every day
                </button>
                <button
                  type="button"
                  onClick={() => setRepeatDays([])}
                  className="hover:underline cursor-pointer"
                  style={{ color: 'var(--cc-text-muted)' }}
                >
                  Once
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {DAY_SHORT_LABELS.map((dayName, idx) => {
                const active = repeatDays.includes(idx);
                return (
                  <button
                    key={dayName}
                    type="button"
                    onClick={() => toggleDay(idx)}
                    className="w-12 h-10 rounded-lg text-sm font-medium border transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--cc-accent)' : 'var(--cc-bg)',
                      borderColor: active ? 'var(--cc-accent)' : 'var(--cc-border)',
                      color: active ? 'var(--cc-accent-fg)' : 'var(--cc-text)',
                    }}
                  >
                    {dayName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sound & Snooze */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex flex-col gap-2.5">
              <label htmlFor="alarm-sound" className="text-sm font-medium" style={{ color: 'var(--cc-text-muted)' }}>
                Alarm Tone
              </label>
              <div className="flex items-center gap-2">
                <select
                  id="alarm-sound"
                  value={sound}
                  onChange={(e) => setSound(e.target.value as SoundId)}
                  className="flex-1 px-4 py-2.5 text-sm rounded-lg border cursor-pointer"
                  style={{
                    backgroundColor: 'var(--cc-bg)',
                    borderColor: 'var(--cc-border)',
                    color: 'var(--cc-text)',
                  }}
                >
                  {SOUND_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.name} — {opt.description}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => soundEngine.playOnce(sound)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    borderColor: 'var(--cc-border)',
                    color: 'var(--cc-text)',
                  }}
                >
                  <Volume2 className="w-4 h-4" />
                  Preview
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="text-sm font-medium" style={{ color: 'var(--cc-text-muted)' }}>
                Snooze Duration
              </span>
              <div className="flex items-center gap-2">
                {SNOOZE_OPTIONS.map((mins) => {
                  const active = snoozeMinutes === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setSnoozeMinutes(mins)}
                      className="px-3.5 py-2.5 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--cc-accent)' : 'var(--cc-bg)',
                        borderColor: active ? 'var(--cc-accent)' : 'var(--cc-border)',
                        color: active ? 'var(--cc-accent-fg)' : 'var(--cc-text)',
                      }}
                    >
                      {mins} min
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div
            className="pt-4 border-t flex items-center justify-end gap-3"
            style={{ borderColor: 'var(--cc-border)' }}
          >
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--cc-border)', color: 'var(--cc-text)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-lg cursor-pointer"
              style={{
                backgroundColor: 'var(--cc-accent)',
                color: 'var(--cc-accent-fg)',
              }}
            >
              <Check className="w-4 h-4" />
              {editingId ? 'Save Changes' : 'Save Alarm'}
            </button>
          </div>
        </form>
      )}

      {/* Alarm List */}
      {sortedAlarms.length === 0 ? (
        <div
          className="p-12 rounded-2xl border text-center flex flex-col items-center gap-4"
          style={{
            backgroundColor: 'var(--cc-surface)',
            borderColor: 'var(--cc-border)',
          }}
        >
          <Bell className="w-8 h-8" style={{ color: 'var(--cc-text-muted)' }} />
          <div>
            <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--cc-text)' }}>
              No alarms set yet
            </h2>
            <p className="mt-1 text-sm max-w-md mx-auto" style={{ color: 'var(--cc-text-muted)' }}>
              Create wake-up alarms, daily reminders, or recurring weekday alerts with custom synthesized tones.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="mt-1 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg cursor-pointer"
            style={{ backgroundColor: 'var(--cc-accent)', color: 'var(--cc-accent-fg)' }}
          >
            <Plus className="w-4 h-4" />
            Add Your First Alarm
          </button>
        </div>
      ) : (
        <div
          className="rounded-2xl border divide-y overflow-hidden"
          style={{
            backgroundColor: 'var(--cc-surface)',
            borderColor: 'var(--cc-border)',
          }}
        >
          {sortedAlarms.map((alarm) => {
            const { time, period } = formatAlarmTime(alarm.hour, alarm.minute, use24Hour);
            const nextDate = getNextAlarmOccurrence(alarm, now);
            const soundObj = SOUND_OPTIONS.find((s) => s.id === alarm.sound);

            return (
              <div
                key={alarm.id}
                className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-opacity"
                style={{
                  borderColor: 'var(--cc-border)',
                  opacity: alarm.enabled ? 1 : 0.62,
                }}
              >
                <div className="flex items-center gap-6 min-w-0">
                  <div className="flex items-baseline gap-1.5 shrink-0">
                    <span
                      className="font-mono-tabular text-3xl sm:text-4xl font-semibold tracking-tight"
                      style={{ color: 'var(--cc-text)' }}
                    >
                      {time}
                    </span>
                    {period && (
                      <span
                        className="text-sm font-semibold"
                        style={{ color: 'var(--cc-accent)' }}
                      >
                        {period}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p
                      className="font-display text-base font-semibold truncate"
                      style={{ color: 'var(--cc-text)' }}
                    >
                      {alarm.label}
                    </p>
                    <div
                      className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm tabular-nums"
                      style={{ color: 'var(--cc-text-muted)' }}
                    >
                      <span>{formatRepeatSummary(alarm.repeatDays)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{soundObj?.name ?? 'Chime'}</span>
                      <span aria-hidden="true">·</span>
                      <span>Snooze {alarm.snoozeMinutes}m</span>
                      {nextDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Rings in {formatCountdownShort(nextDate.getTime() - now.getTime())}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Controls */}
                <div className="flex items-center gap-2 sm:gap-3 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => onTriggerTestAlarm(alarm)}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    style={{
                      borderColor: 'var(--cc-border)',
                      color: 'var(--cc-text-muted)',
                    }}
                    title="Test how this alarm sounds and rings"
                  >
                    Test
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditForm(alarm)}
                    className="p-2 rounded-lg border transition-colors cursor-pointer"
                    style={{ borderColor: 'var(--cc-border)', color: 'var(--cc-text-muted)' }}
                    aria-label={`Edit ${alarm.label}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteAlarm(alarm.id)}
                    className="p-2 rounded-lg border transition-colors cursor-pointer"
                    style={{ borderColor: 'var(--cc-border)', color: 'var(--cc-danger)' }}
                    aria-label={`Delete ${alarm.label}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  {/* Enable / Disable Toggle */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={alarm.enabled}
                    aria-label={`Toggle ${alarm.label}`}
                    onClick={() =>
                      onUpdateAlarm(alarm.id, {
                        enabled: !alarm.enabled,
                        lastTriggeredKey: undefined,
                      })
                    }
                    className="relative w-12 h-7 rounded-full transition-colors cursor-pointer ml-1 shrink-0"
                    style={{
                      backgroundColor: alarm.enabled ? 'var(--cc-accent)' : 'var(--cc-border)',
                    }}
                  >
                    <span
                      className="block w-5 h-5 rounded-full transition-transform"
                      style={{
                        backgroundColor: '#ffffff',
                        transform: alarm.enabled ? 'translateX(24px)' : 'translateX(4px)',
                      }}
                    />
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
