import React from 'react';
import {Droplets, X} from 'lucide-react';
import {formatWaterAmount} from '../utils/date';

interface WaterReminderBannerProps {
  visible: boolean;
  remainingMl: number;
  unit: 'ml' | 'oz';
  onLogQuickWater: () => void;
  onSnooze: () => void;
  onDismiss: () => void;
}

export const WaterReminderBanner: React.FC<WaterReminderBannerProps> = ({
  visible,
  remainingMl,
  unit,
  onLogQuickWater,
  onSnooze,
  onDismiss,
}) => {
  if (!visible) return null;

  return (
    <div
      role="alert"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] max-w-md rounded-3xl bg-white/95 dark:bg-[#1C1C1E]/95 backdrop-blur-md border border-slate-900/10 dark:border-white/15 shadow-xl p-4 transition-all"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-2xl bg-sky-50 dark:bg-sky-500/15 text-[#0284C7] dark:text-sky-400 flex items-center justify-center shrink-0">
          <Droplets className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold text-[#111827] dark:text-white">Time to Hydrate</p>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss reminder"
              className="min-h-[36px] min-w-[36px] -mr-1.5 -mt-1.5 flex items-center justify-center rounded-xl text-[#6B7280] dark:text-[#9CA3AF] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 tabular-nums">
            {remainingMl > 0
              ? `${formatWaterAmount(remainingMl, unit)} left to reach your daily water goal.`
              : 'You hit your goal today — keep sipping to stay refreshed.'}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={onLogQuickWater}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#0284C7] hover:bg-sky-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Log {unit === 'oz' ? '8.5 fl oz' : '250 ml'}
            </button>
            <button
              type="button"
              onClick={onSnooze}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-slate-200/80 dark:hover:bg-[#3A3A3C] text-[#111827] dark:text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Snooze 15m
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
