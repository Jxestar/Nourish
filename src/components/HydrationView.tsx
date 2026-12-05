import React, {useState} from 'react';
import {Bell, BellOff, Clock, Droplets, RotateCcw, Trash2} from 'lucide-react';
import type {WaterEntry, WaterReminderSettings} from '../types/nutrition';
import {formatHourLabel, formatShortTime, formatWaterAmount} from '../utils/date';
import {RingProgress} from './RingProgress';

interface HydrationViewProps {
  dayWaterEntries: WaterEntry[];
  settings: WaterReminderSettings;
  nextReminderText: string;
  notificationPermission: NotificationPermission | 'unsupported';
  onAddWater: (amountMl: number, label: string) => void;
  onDeleteWater: (id: string) => void;
  onUndoLastWater: () => void;
  onUpdateSettings: (patch: Partial<WaterReminderSettings>) => void;
  onRequestNotificationPermission: () => Promise<void>;
  onTriggerTestReminder: () => void;
}

const INTERVAL_OPTIONS = [30, 45, 60, 90, 120];
const QUICK_AMOUNTS_ML = [
  {ml: 150, label: 'Small glass'},
  {ml: 250, label: 'Glass'},
  {ml: 350, label: 'Tumbler'},
  {ml: 500, label: 'Bottle'},
];

export const HydrationView: React.FC<HydrationViewProps> = ({
  dayWaterEntries,
  settings,
  nextReminderText,
  notificationPermission,
  onAddWater,
  onDeleteWater,
  onUndoLastWater,
  onUpdateSettings,
  onRequestNotificationPermission,
  onTriggerTestReminder,
}) => {
  const [customAmount, setCustomAmount] = useState('');
  const [customLabel, setCustomLabel] = useState('');

  const totalMl = dayWaterEntries.reduce((sum, entry) => sum + entry.amountMl, 0);
  const remainingMl = Math.max(0, settings.dailyGoalMl - totalMl);
  const progressPct = Math.min(100, Math.round((totalMl / Math.max(1, settings.dailyGoalMl)) * 100));

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number.parseFloat(customAmount);
    if (Number.isNaN(numeric) || numeric <= 0) return;
    const ml = settings.unit === 'oz' ? Math.round(numeric * 29.5735) : Math.round(numeric);
    onAddWater(ml, customLabel.trim() || 'Custom drink');
    setCustomAmount('');
    setCustomLabel('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-7 space-y-5">
        <section
          aria-label="Daily Water Intake"
          className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                Hydration Balance
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-[#111827] dark:text-white mt-0.5">
                Daily Water Intake
              </h2>
            </div>

            <div
              className="inline-flex items-center p-1 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E]"
              role="group"
              aria-label="Volume unit"
            >
              {(['ml', 'oz'] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => onUpdateSettings({unit})}
                  className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    settings.unit === unit
                      ? 'bg-white dark:bg-[#1C1C1E] text-[#111827] dark:text-white shadow-xs'
                      : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white'
                  }`}
                >
                  {unit === 'ml' ? 'Milliliters (ml)' : 'Fluid oz'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center gap-7">
            <RingProgress
              value={totalMl}
              max={settings.dailyGoalMl}
              size={180}
              strokeWidth={16}
              color="#0284C7"
              trackClassName="stroke-[#E0F2FE] dark:stroke-sky-950/80"
              ariaLabel={`${progressPct}% of daily water target`}
            >
              <Droplets className="w-5 h-5 text-[#0284C7] dark:text-sky-400 mb-1" />
              <span className="text-2xl font-bold text-[#111827] dark:text-white tabular-nums">
                {formatWaterAmount(totalMl, settings.unit)}
              </span>
              <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums mt-0.5">
                {progressPct}% of {formatWaterAmount(settings.dailyGoalMl, settings.unit)}
              </span>
            </RingProgress>

            <div className="w-full flex-1 space-y-4">
              <div>
                <p className="text-sm font-semibold text-[#111827] dark:text-white">
                  {remainingMl > 0
                    ? `${formatWaterAmount(remainingMl, settings.unit)} remaining today`
                    : 'Daily hydration goal reached'}
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 tabular-nums">
                  {dayWaterEntries.length} logged sip{dayWaterEntries.length === 1 ? '' : 's'} ·{' '}
                  {nextReminderText}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {QUICK_AMOUNTS_ML.map((preset) => (
                  <button
                    key={preset.ml}
                    type="button"
                    onClick={() => onAddWater(preset.ml, preset.label)}
                    className="min-h-[52px] px-3.5 py-2.5 rounded-2xl bg-sky-50 dark:bg-sky-500/15 hover:bg-sky-100 dark:hover:bg-sky-500/25 text-left transition-colors active:scale-[0.98] cursor-pointer"
                  >
                    <p className="text-sm font-bold text-[#0369A1] dark:text-sky-300 tabular-nums">
                      +
                      {settings.unit === 'oz'
                        ? `${Math.round((preset.ml / 29.5735) * 10) / 10} fl oz`
                        : `${preset.ml} ml`}
                    </p>
                    <p className="text-[11px] text-sky-700/80 dark:text-sky-200/70">
                      {preset.label}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <form
            onSubmit={handleCustomSubmit}
            className="mt-6 pt-5 border-t border-slate-100 dark:border-white/[0.08] flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="number"
              min="1"
              step={settings.unit === 'oz' ? '0.5' : '10'}
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              placeholder={
                settings.unit === 'oz' ? 'Custom fl oz (e.g. 16)' : 'Custom ml (e.g. 400)'
              }
              className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm text-[#111827] dark:text-white placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/35 tabular-nums"
            />
            <input
              type="text"
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              placeholder="Label (optional, e.g. Herbal tea)"
              className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm text-[#111827] dark:text-white placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/35"
            />
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#0284C7] hover:bg-sky-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Log Drink
            </button>
          </form>
        </section>

        <section
          aria-label="Hydration History"
          className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] overflow-hidden"
        >
          <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-3 border-b border-slate-100 dark:border-white/[0.08]">
            <div>
              <h3 className="text-base font-bold text-[#111827] dark:text-white">
                Today&apos;s Log
              </h3>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                {dayWaterEntries.length} entr{dayWaterEntries.length === 1 ? 'y' : 'ies'} recorded
              </p>
            </div>
            {dayWaterEntries.length > 0 && (
              <button
                type="button"
                onClick={onUndoLastWater}
                className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo Last</span>
              </button>
            )}
          </div>

          {dayWaterEntries.length === 0 ? (
            <div className="px-6 py-9 text-center">
              <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                No water logged for this date yet.
              </p>
              <p className="text-xs text-[#9CA3AF] dark:text-[#6B7280] mt-1">
                Tap any quick volume button above to start your hydration streak.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-white/[0.08]">
              {dayWaterEntries.map((entry) => (
                <li
                  key={entry.id}
                  className="px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-500/15 text-[#0284C7] dark:text-sky-400 flex items-center justify-center shrink-0">
                      <Droplets className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#111827] dark:text-white truncate">
                        {entry.label}
                      </p>
                      <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                        {formatShortTime(entry.timestamp)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold text-[#0369A1] dark:text-sky-300 tabular-nums">
                      +{formatWaterAmount(entry.amountMl, settings.unit)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteWater(entry.id)}
                      aria-label={`Remove ${entry.label}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#DC2626] dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="lg:col-span-5 space-y-5">
        <section
          aria-label="Water Reminder System"
          className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-5 sm:p-6 space-y-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-50 dark:bg-sky-500/15 text-[#0284C7] dark:text-sky-400 flex items-center justify-center shrink-0">
                {settings.enabled ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
              </div>
              <div>
                <h2 className="text-base font-bold text-[#111827] dark:text-white">
                  Water Reminders
                </h2>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                  {nextReminderText}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={settings.enabled}
              aria-label="Toggle water reminders"
              onClick={() => onUpdateSettings({enabled: !settings.enabled, snoozedUntil: null})}
              className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                settings.enabled ? 'bg-[#0284C7]' : 'bg-slate-200 dark:bg-[#3A3A3C]'
              }`}
            >
              <span
                className={`inline-block h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${
                  settings.enabled ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-white/[0.08] space-y-2.5">
            <div className="flex items-center justify-between text-sm">
              <label
                htmlFor="water-goal-slider"
                className="font-semibold text-[#111827] dark:text-white"
              >
                Daily Target
              </label>
              <span className="font-bold text-[#0284C7] dark:text-sky-400 tabular-nums">
                {formatWaterAmount(settings.dailyGoalMl, settings.unit)}
              </span>
            </div>
            <input
              id="water-goal-slider"
              type="range"
              min="1200"
              max="4500"
              step="100"
              value={settings.dailyGoalMl}
              onChange={(e) => onUpdateSettings({dailyGoalMl: Number(e.target.value)})}
              className="w-full accent-[#0284C7] h-2 bg-slate-200 dark:bg-[#2C2C2E] rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
              <span>{formatWaterAmount(1200, settings.unit)}</span>
              <span>{formatWaterAmount(2500, settings.unit)}</span>
              <span>{formatWaterAmount(4500, settings.unit)}</span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-white/[0.08] space-y-2.5">
            <p className="text-sm font-semibold text-[#111827] dark:text-white">
              Reminder Interval
            </p>
            <div className="grid grid-cols-5 gap-1.5">
              {INTERVAL_OPTIONS.map((mins) => {
                const active = settings.intervalMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        intervalMinutes: mins,
                        lastNotifiedAt: Date.now(),
                        snoozedUntil: null,
                      })
                    }
                    className={`min-h-[44px] rounded-xl text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#111827] dark:bg-white text-white dark:text-[#111827]'
                        : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#374151] dark:text-[#D1D5DB] hover:bg-slate-200/70 dark:hover:bg-[#3A3A3C]'
                    }`}
                  >
                    {mins >= 60 ? `${mins / 60}h` : `${mins}m`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-white/[0.08] space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111827] dark:text-white">
              <Clock className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF]" />
              <span>Active Hours</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Start</span>
                <select
                  value={settings.startHour}
                  onChange={(e) => onUpdateSettings({startHour: Number(e.target.value)})}
                  className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-medium text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0284C7]/35"
                >
                  {[5, 6, 7, 8, 9, 10, 11].map((h) => (
                    <option key={h} value={h}>
                      {formatHourLabel(h)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Quiet After</span>
                <select
                  value={settings.endHour}
                  onChange={(e) => onUpdateSettings({endHour: Number(e.target.value)})}
                  className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-medium text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0284C7]/35"
                >
                  {[18, 19, 20, 21, 22, 23].map((h) => (
                    <option key={h} value={h}>
                      {formatHourLabel(h)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#111827] dark:text-white">
                  System Notifications
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                  {notificationPermission === 'granted'
                    ? 'Browser alerts enabled alongside in-app banners'
                    : notificationPermission === 'denied'
                      ? 'Blocked in browser settings · In-app banners still work'
                      : notificationPermission === 'unsupported'
                        ? 'Using interactive in-app reminder banners'
                        : 'Enable optional OS alerts when app is open'}
                </p>
              </div>
              {notificationPermission === 'default' && (
                <button
                  type="button"
                  onClick={onRequestNotificationPermission}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-slate-200/70 dark:hover:bg-[#3A3A3C] text-xs font-semibold text-[#111827] dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Enable Alerts
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onTriggerTestReminder}
              className="w-full min-h-[48px] rounded-xl bg-[#111827] dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-[#111827] text-sm font-semibold transition-colors cursor-pointer"
            >
              Send Test Reminder Now
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
