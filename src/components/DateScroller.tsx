import React from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react';
import {formatReadableDate, getLastNDays, getTodayKey, parseDateKey, toDateKey} from '../utils/date';

interface DateScrollerProps {
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  loggedDates: Set<string>;
}

export const DateScroller: React.FC<DateScrollerProps> = ({
  selectedDate,
  onSelectDate,
  loggedDates,
}) => {
  const days = getLastNDays(7, selectedDate);
  const todayKey = getTodayKey();

  const shiftDate = (delta: number) => {
    const d = parseDateKey(selectedDate);
    d.setDate(d.getDate() + delta);
    const nextKey = toDateKey(d);
    if (nextKey <= todayKey) {
      onSelectDate(nextKey);
    }
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827] dark:text-[#F9FAFB] truncate">
          {formatReadableDate(selectedDate)}
        </h1>
        {selectedDate !== todayKey && (
          <button
            type="button"
            onClick={() => onSelectDate(todayKey)}
            className="min-h-[36px] px-3 py-1 text-xs font-medium text-[#E11D48] dark:text-[#FF375F] hover:text-[#BE123C] dark:hover:text-rose-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Jump to Today
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => shiftDate(-1)}
          aria-label="Previous day"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#6B7280] dark:text-[#9CA3AF] hover:bg-white dark:hover:bg-[#1C1C1E] hover:text-[#111827] dark:hover:text-white transition-colors shrink-0 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
          {days.map((day) => {
            const isActive = day.key === selectedDate;
            const hasLog = loggedDates.has(day.key);
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => onSelectDate(day.key)}
                aria-pressed={isActive}
                className={`min-h-[48px] min-w-[44px] px-2.5 py-1.5 rounded-2xl flex flex-col items-center justify-center transition-colors shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#111827] text-white dark:bg-white dark:text-[#111827]'
                    : 'bg-white/80 dark:bg-[#1C1C1E] text-[#374151] dark:text-[#E5E7EB] hover:bg-white dark:hover:bg-[#2C2C2E] border border-slate-900/[0.05] dark:border-white/[0.08]'
                }`}
              >
                <span
                  className={`text-[11px] font-medium leading-none ${
                    isActive
                      ? 'text-slate-300 dark:text-slate-500'
                      : 'text-[#6B7280] dark:text-[#9CA3AF]'
                  }`}
                >
                  {day.dayShort}
                </span>
                <span className="text-sm font-semibold tabular-nums mt-1 leading-none">
                  {day.dayNum}
                </span>
                <span
                  aria-hidden="true"
                  className={`mt-1 h-0.5 w-3 rounded-full ${
                    hasLog
                      ? isActive
                        ? 'bg-[#FF2D55]'
                        : 'bg-[#E11D48]/60 dark:bg-[#FF375F]/75'
                      : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => shiftDate(1)}
          disabled={selectedDate >= todayKey}
          aria-label="Next day"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#6B7280] dark:text-[#9CA3AF] hover:bg-white dark:hover:bg-[#1C1C1E] hover:text-[#111827] dark:hover:text-white disabled:opacity-35 disabled:pointer-events-none transition-colors shrink-0 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
