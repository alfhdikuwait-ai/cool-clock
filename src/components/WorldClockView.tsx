import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2, Sun, Moon, RotateCcw, Globe } from 'lucide-react';
import { WorldCity } from '../types/clock';
import { WORLD_CITY_CATALOG } from '../data/cities';

interface WorldClockViewProps {
  now: Date;
  use24Hour: boolean;
  cities: WorldCity[];
  onAddCity: (city: WorldCity) => void;
  onRemoveCity: (id: string) => void;
}

function getCityTimeInfo(targetDate: Date, timezone: string, use24Hour: boolean) {
  const timeStr = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: !use24Hour,
  }).format(targetDate);

  const dateStr = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(targetDate);

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(targetDate);

  const lookup = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const cityHour = lookup('hour');
  const cityAsUtc = Date.UTC(lookup('year'), lookup('month') - 1, lookup('day'), cityHour, lookup('minute'));
  const localAsUtc = Date.UTC(
    targetDate.getFullYear(),
    targetDate.getMonth(),
    targetDate.getDate(),
    targetDate.getHours(),
    targetDate.getMinutes()
  );

  const diffMinutes = Math.round((cityAsUtc - localAsUtc) / 60000);
  const diffHours = diffMinutes / 60;
  let offsetLabel = 'Same time';
  if (diffMinutes !== 0) {
    const sign = diffHours > 0 ? '+' : '';
    const formattedHrs = Number.isInteger(diffHours) ? `${diffHours}h` : `${diffHours.toFixed(1)}h`;
    offsetLabel = `${sign}${formattedHrs}`;
  }

  const cityDayStart = Date.UTC(lookup('year'), lookup('month') - 1, lookup('day'));
  const localDayStart = Date.UTC(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
  const dayDelta = Math.round((cityDayStart - localDayStart) / 86400000);
  const dayLabel = dayDelta === 0 ? 'Today' : dayDelta > 0 ? 'Tomorrow' : 'Yesterday';

  const isDaytime = cityHour >= 6 && cityHour < 18;

  return { timeStr, dateStr, offsetLabel, dayLabel, isDaytime };
}

export const WorldClockView: React.FC<WorldClockViewProps> = ({
  now,
  use24Hour,
  cities,
  onAddCity,
  onRemoveCity,
}) => {
  const [search, setSearch] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [offsetHours, setOffsetHours] = useState(0);

  const referenceDate = useMemo(
    () => new Date(now.getTime() + offsetHours * 3600 * 1000),
    [now, offsetHours]
  );

  const addedIds = useMemo(() => new Set(cities.map((c) => c.id)), [cities]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return WORLD_CITY_CATALOG.filter((c) => {
      if (addedIds.has(c.id)) return false;
      if (!q) return true;
      return (
        c.city.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        c.timezone.toLowerCase().includes(q)
      );
    });
  }, [search, addedIds]);

  const localFormatted = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: !use24Hour,
  }).format(referenceDate);

  return (
    <div className="w-full flex flex-col gap-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight" style={{ color: 'var(--cc-text)' }}>
            World Clock
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--cc-text-muted)' }}>
            Compare live international time zones or slide the time converter to plan across regions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPickerOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            backgroundColor: pickerOpen ? 'var(--cc-surface-alt)' : 'var(--cc-accent)',
            color: pickerOpen ? 'var(--cc-text)' : 'var(--cc-accent-fg)',
          }}
        >
          <Plus className="w-4 h-4" />
          {pickerOpen ? 'Done Adding' : 'Add City'}
        </button>
      </div>

      {/* Add City Picker */}
      {pickerOpen && (
        <section
          className="p-6 rounded-2xl border flex flex-col gap-4"
          style={{
            backgroundColor: 'var(--cc-surface)',
            borderColor: 'var(--cc-border)',
          }}
        >
          <div className="relative">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--cc-text-muted)' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search city or country (e.g. Tokyo, Kuwait, London, Zurich)..."
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border"
              style={{
                backgroundColor: 'var(--cc-bg)',
                borderColor: 'var(--cc-border)',
                color: 'var(--cc-text)',
              }}
            />
          </div>

          {filteredCatalog.length === 0 ? (
            <p className="text-sm py-3 text-center" style={{ color: 'var(--cc-text-muted)' }}>
              No matching cities available to add.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto pr-1">
              {filteredCatalog.map((city) => {
                const preview = getCityTimeInfo(referenceDate, city.timezone, use24Hour);
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => {
                      onAddCity(city);
                      setSearch('');
                    }}
                    className="p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--cc-bg)',
                      borderColor: 'var(--cc-border)',
                    }}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: 'var(--cc-text)' }}>
                        {city.city}
                      </p>
                      <p className="text-xs truncate" style={{ color: 'var(--cc-text-muted)' }}>
                        {city.country}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-sm font-medium shrink-0" style={{ color: 'var(--cc-text)' }}>
                      {preview.timeStr}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Time Converter Slider */}
      <section
        className="p-5 sm:p-6 rounded-2xl border flex flex-col gap-3"
        style={{
          backgroundColor: 'var(--cc-surface)',
          borderColor: 'var(--cc-border)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-sm font-medium" style={{ color: 'var(--cc-text)' }}>
              Time Converter
            </span>
            <span className="text-sm tabular-nums" style={{ color: 'var(--cc-text-muted)' }}>
              {offsetHours === 0
                ? `Live local time (${localFormatted})`
                : `Previewing ${offsetHours > 0 ? `+${offsetHours}h` : `${offsetHours}h`} from now · Local ${localFormatted}`}
            </span>
          </div>

          {offsetHours !== 0 && (
            <button
              type="button"
              onClick={() => setOffsetHours(0)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer"
              style={{ borderColor: 'var(--cc-border)', color: 'var(--cc-accent)' }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Back to Live
            </button>
          )}
        </div>

        <div className="flex items-center gap-4">
          <span className="text-xs font-mono-tabular shrink-0" style={{ color: 'var(--cc-text-muted)' }}>
            -12h
          </span>
          <input
            type="range"
            min={-12}
            max={12}
            step={0.5}
            value={offsetHours}
            onChange={(e) => setOffsetHours(Number(e.target.value))}
            aria-label="Preview time offset in hours"
            className="w-full cc-slider"
          />
          <span className="text-xs font-mono-tabular shrink-0" style={{ color: 'var(--cc-text-muted)' }}>
            +12h
          </span>
        </div>
      </section>

      {/* City Cards */}
      {cities.length === 0 ? (
        <div
          className="p-12 rounded-2xl border text-center flex flex-col items-center gap-4"
          style={{ backgroundColor: 'var(--cc-surface)', borderColor: 'var(--cc-border)' }}
        >
          <Globe className="w-8 h-8" style={{ color: 'var(--cc-text-muted)' }} />
          <div>
            <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--cc-text)' }}>
              No world cities pinned
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--cc-text-muted)' }}>
              Add cities around the world to track international hours side by side.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg cursor-pointer"
            style={{ backgroundColor: 'var(--cc-accent)', color: 'var(--cc-accent-fg)' }}
          >
            <Plus className="w-4 h-4" />
            Add City
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {cities.map((city) => {
            const info = getCityTimeInfo(referenceDate, city.timezone, use24Hour);
            return (
              <div
                key={city.id}
                className="p-6 rounded-2xl border flex flex-col justify-between gap-5"
                style={{
                  backgroundColor: 'var(--cc-surface)',
                  borderColor: 'var(--cc-border)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-semibold truncate" style={{ color: 'var(--cc-text)' }}>
                      {city.city}
                    </h3>
                    <p className="text-xs truncate" style={{ color: 'var(--cc-text-muted)' }}>
                      {city.country}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveCity(city.id)}
                    className="p-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
                    style={{ color: 'var(--cc-text-muted)' }}
                    aria-label={`Remove ${city.city}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <div
                    className="font-mono-tabular text-3xl sm:text-4xl font-semibold tracking-tight"
                    style={{ color: 'var(--cc-digit)' }}
                  >
                    {info.timeStr}
                  </div>
                  <div
                    className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums"
                    style={{ color: 'var(--cc-text-muted)' }}
                  >
                    <span className="inline-flex items-center gap-1">
                      {info.isDaytime ? (
                        <Sun className="w-3.5 h-3.5" style={{ color: 'var(--cc-accent)' }} />
                      ) : (
                        <Moon className="w-3.5 h-3.5" />
                      )}
                      {info.isDaytime ? 'Day' : 'Night'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{info.dayLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{info.offsetLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{info.dateStr}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
