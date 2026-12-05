import React from 'react';
import {
  Activity,
  ChevronRight,
  Droplets,
  Flame,
  Footprints,
  Moon,
  Plus,
  Scale,
} from 'lucide-react';
import type {
  AppTab,
  FoodEntry,
  HealthDayMetrics,
  MealType,
  NutritionGoals,
  WaterEntry,
  WaterReminderSettings,
} from '../types/nutrition';
import {formatWaterAmount} from '../utils/date';
import {RingProgress} from './RingProgress';

interface SummaryViewProps {
  selectedDate: string;
  dayFoodEntries: FoodEntry[];
  dayWaterEntries: WaterEntry[];
  waterSettings: WaterReminderSettings;
  dayHealth: HealthDayMetrics | undefined;
  goals: NutritionGoals;
  nextReminderText: string;
  onOpenLogSheet: (mealType?: MealType) => void;
  onAddWater: (amountMl: number, label: string) => void;
  onNavigateTab: (tab: AppTab) => void;
}

const MEAL_SECTIONS: Array<{key: MealType; label: string; suggestedWindow: string}> = [
  {key: 'breakfast', label: 'Breakfast', suggestedWindow: 'Morning fuel'},
  {key: 'lunch', label: 'Lunch', suggestedWindow: 'Midday energy'},
  {key: 'dinner', label: 'Dinner', suggestedWindow: 'Evening recovery'},
  {key: 'snacks', label: 'Snacks', suggestedWindow: 'Between meals'},
];

export const SummaryView: React.FC<SummaryViewProps> = ({
  dayFoodEntries,
  dayWaterEntries,
  waterSettings,
  dayHealth,
  goals,
  nextReminderText,
  onOpenLogSheet,
  onAddWater,
  onNavigateTab,
}) => {
  const consumed = dayFoodEntries.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
    }),
    {calories: 0, protein: 0, carbs: 0, fat: 0},
  );

  const activeBurnBonus =
    goals.includeActiveCaloriesInBudget && dayHealth ? dayHealth.activeCalories : 0;
  const totalBudget = goals.dailyCalories + activeBurnBonus;
  const remainingCalories = totalBudget - consumed.calories;
  const isOverBudget = remainingCalories < 0;

  const waterTotalMl = dayWaterEntries.reduce((sum, w) => sum + w.amountMl, 0);
  const waterRemainingMl = Math.max(0, waterSettings.dailyGoalMl - waterTotalMl);
  const waterPercent = Math.min(
    100,
    Math.round((waterTotalMl / Math.max(1, waterSettings.dailyGoalMl)) * 100),
  );

  const macroRows = [
    {
      label: 'Protein',
      current: Math.round(consumed.protein * 10) / 10,
      target: goals.proteinG,
      color: '#2563EB',
      trackBg: 'bg-blue-100 dark:bg-blue-500/20',
    },
    {
      label: 'Carbs',
      current: Math.round(consumed.carbs * 10) / 10,
      target: goals.carbsG,
      color: '#D97706',
      trackBg: 'bg-amber-100 dark:bg-amber-500/20',
    },
    {
      label: 'Fat',
      current: Math.round(consumed.fat * 10) / 10,
      target: goals.fatG,
      color: '#059669',
      trackBg: 'bg-emerald-100 dark:bg-emerald-500/20',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Daily Calories & Macronutrients Hero */}
        <section
          aria-label="Daily Calorie and Macronutrient Summary"
          className="lg:col-span-7 bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-5 sm:p-7 flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                Daily Energy Balance
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-[#111827] dark:text-white mt-0.5">
                Calories &amp; Macros
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('settings')}
              className="min-h-[44px] px-3 text-xs font-medium text-[#E11D48] dark:text-[#FF375F] hover:text-[#BE123C] dark:hover:text-rose-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Adjust Goals
            </button>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center gap-7 sm:gap-9">
            <RingProgress
              value={consumed.calories}
              max={totalBudget}
              size={184}
              strokeWidth={16}
              color={isOverBudget ? '#DC2626' : '#FF2D55'}
              trackClassName="stroke-[#F1F5F9] dark:stroke-[#2C2C2E]"
              ariaLabel={`${Math.round(consumed.calories)} of ${totalBudget} calories consumed`}
            >
              <span className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                {isOverBudget ? 'Over budget' : 'Remaining'}
              </span>
              <span
                className={`text-3xl font-bold tracking-tight tabular-nums mt-0.5 ${
                  isOverBudget ? 'text-[#DC2626] dark:text-rose-400' : 'text-[#111827] dark:text-white'
                }`}
              >
                {Math.abs(Math.round(remainingCalories)).toLocaleString()}
              </span>
              <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 tabular-nums">
                kcal left of {totalBudget.toLocaleString()}
              </span>
            </RingProgress>

            <div className="w-full flex-1 space-y-4">
              {macroRows.map((macro) => {
                const pct = Math.min(100, Math.round((macro.current / Math.max(1, macro.target)) * 100));
                const leftG = Math.max(0, Math.round((macro.target - macro.current) * 10) / 10);
                return (
                  <div key={macro.label} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-semibold text-[#111827] dark:text-white">
                        {macro.label}
                      </span>
                      <span className="tabular-nums text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                        <strong className="font-semibold text-[#111827] dark:text-white">
                          {macro.current}g
                        </strong>{' '}
                        / {macro.target}g · {leftG}g left
                      </span>
                    </div>
                    <div className={`h-2.5 w-full rounded-full overflow-hidden ${macro.trackBg}`}>
                      <div
                        className="h-full rounded-full transition-[width] duration-300 ease-out"
                        style={{width: `${pct}%`, backgroundColor: macro.color}}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-7 pt-5 border-t border-slate-100 dark:border-white/[0.08] grid grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Base Goal</p>
              <p className="text-base sm:text-lg font-bold text-[#111827] dark:text-white tabular-nums mt-0.5">
                {goals.dailyCalories.toLocaleString()}
                <span className="text-xs font-normal text-[#6B7280] dark:text-[#9CA3AF] ml-1">
                  kcal
                </span>
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Food Logged</p>
              <p className="text-base sm:text-lg font-bold text-[#E11D48] dark:text-[#FF375F] tabular-nums mt-0.5">
                {Math.round(consumed.calories).toLocaleString()}
                <span className="text-xs font-normal text-[#6B7280] dark:text-[#9CA3AF] ml-1">
                  kcal
                </span>
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Apple Health</p>
              <p className="text-base sm:text-lg font-bold text-[#059669] dark:text-emerald-400 tabular-nums mt-0.5">
                +{activeBurnBonus.toLocaleString()}
                <span className="text-xs font-normal text-[#6B7280] dark:text-[#9CA3AF] ml-1">
                  active
                </span>
              </p>
            </div>
          </div>
        </section>

        {/* Right Column: Quick Hydration + Apple Health Snapshot */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <section
            aria-label="Hydration Progress"
            className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-5 sm:p-6 flex flex-col justify-between flex-1"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-500/15 text-[#0284C7] dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Droplets className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#111827] dark:text-white">Hydration</h2>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">{nextReminderText}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('hydration')}
                className="min-h-[44px] px-2 inline-flex items-center gap-1 text-xs font-medium text-[#0284C7] dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Schedule</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 flex items-center gap-5">
              <RingProgress
                value={waterTotalMl}
                max={waterSettings.dailyGoalMl}
                size={94}
                strokeWidth={10}
                color="#0284C7"
                trackClassName="stroke-[#E0F2FE] dark:stroke-sky-950/80"
                ariaLabel={`${waterPercent}% of daily water goal`}
              >
                <span className="text-lg font-bold text-[#111827] dark:text-white tabular-nums">
                  {waterPercent}%
                </span>
              </RingProgress>

              <div className="flex-1 min-w-0">
                <p className="text-2xl font-bold text-[#111827] dark:text-white tabular-nums">
                  {formatWaterAmount(waterTotalMl, waterSettings.unit)}
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 tabular-nums">
                  {waterRemainingMl > 0
                    ? `${formatWaterAmount(waterRemainingMl, waterSettings.unit)} left to reach ${formatWaterAmount(waterSettings.dailyGoalMl, waterSettings.unit)}`
                    : 'Daily hydration target reached'}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2">
              {[
                {ml: 150, label: 'Small glass'},
                {ml: 250, label: 'Cup'},
                {ml: 500, label: 'Bottle'},
              ].map((preset) => (
                <button
                  key={preset.ml}
                  type="button"
                  onClick={() => onAddWater(preset.ml, preset.label)}
                  className="min-h-[44px] px-2.5 py-2 rounded-xl bg-sky-50 dark:bg-sky-500/15 hover:bg-sky-100 dark:hover:bg-sky-500/25 text-[#0369A1] dark:text-sky-300 text-xs font-semibold tabular-nums transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap"
                >
                  +
                  {waterSettings.unit === 'oz'
                    ? `${Math.round(preset.ml / 29.5735)} oz`
                    : `${preset.ml} ml`}
                </button>
              ))}
            </div>
          </section>

          <section
            aria-label="Apple Health Snapshot"
            className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-[#E11D48] dark:text-[#FF375F] flex items-center justify-center shrink-0">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#111827] dark:text-white">
                    Apple Health
                  </h2>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    {dayHealth
                      ? dayHealth.source === 'apple_health_xml'
                        ? 'Synced from Apple Health XML'
                        : dayHealth.source === 'csv'
                          ? 'Imported from Health CSV'
                          : dayHealth.source === 'manual'
                            ? 'Edited on device'
                            : 'Sample Apple Health data'
                      : 'No data for this date'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('health')}
                className="min-h-[44px] px-2 inline-flex items-center gap-1 text-xs font-medium text-[#E11D48] dark:text-[#FF375F] hover:text-[#BE123C] dark:hover:text-rose-300 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Manage</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 pt-3 border-t border-slate-100 dark:border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <Flame className="w-4 h-4 text-[#FF2D55] shrink-0" />
                <div>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">Active Energy</p>
                  <p className="text-sm font-semibold text-[#111827] dark:text-white tabular-nums">
                    {dayHealth ? `${dayHealth.activeCalories.toLocaleString()} kcal` : '—'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Footprints className="w-4 h-4 text-[#D97706] dark:text-amber-400 shrink-0" />
                <div>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">Steps</p>
                  <p className="text-sm font-semibold text-[#111827] dark:text-white tabular-nums">
                    {dayHealth ? dayHealth.steps.toLocaleString() : '—'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Scale className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
                <div>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">Body Weight</p>
                  <p className="text-sm font-semibold text-[#111827] dark:text-white tabular-nums">
                    {dayHealth ? `${dayHealth.weightKg.toFixed(1)} kg` : '—'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Moon className="w-4 h-4 text-[#059669] dark:text-emerald-400 shrink-0" />
                <div>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">Sleep</p>
                  <p className="text-sm font-semibold text-[#111827] dark:text-white tabular-nums">
                    {dayHealth ? `${dayHealth.sleepHours.toFixed(1)} hr` : '—'}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Meals Overview Section */}
      <section
        aria-label="Meals Today"
        className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] overflow-hidden"
      >
        <div className="px-5 sm:px-7 py-5 flex items-center justify-between gap-4 border-b border-slate-100 dark:border-white/[0.08]">
          <div>
            <h2 className="text-lg font-bold text-[#111827] dark:text-white">Meals Logged</h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 tabular-nums">
              {dayFoodEntries.length} item{dayFoodEntries.length === 1 ? '' : 's'} ·{' '}
              {Math.round(consumed.calories).toLocaleString()} kcal total
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('diary')}
            className="min-h-[44px] px-3 inline-flex items-center gap-1 text-xs font-medium text-[#E11D48] dark:text-[#FF375F] hover:text-[#BE123C] dark:hover:text-rose-300 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Open Full Diary</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-100 dark:divide-white/[0.08]">
          {MEAL_SECTIONS.map((section, idx) => {
            const items = dayFoodEntries.filter((f) => f.mealType === section.key);
            const mealCals = items.reduce((s, i) => s + i.calories, 0);
            const mealP = Math.round(items.reduce((s, i) => s + i.protein, 0));
            const mealC = Math.round(items.reduce((s, i) => s + i.carbs, 0));
            const mealF = Math.round(items.reduce((s, i) => s + i.fat, 0));

            return (
              <div
                key={section.key}
                className={`p-5 sm:px-7 flex items-center justify-between gap-4 ${
                  idx >= 2 ? 'md:border-t md:border-slate-100 dark:md:border-white/[0.08]' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => onNavigateTab('diary')}
                  className="flex-1 min-w-0 text-left cursor-pointer group"
                >
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-base font-semibold text-[#111827] dark:text-white group-hover:text-[#E11D48] dark:group-hover:text-[#FF375F] transition-colors">
                      {section.label}
                    </h3>
                    <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                      {items.length > 0 ? `${Math.round(mealCals)} kcal` : section.suggestedWindow}
                    </span>
                  </div>
                  {items.length > 0 ? (
                    <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1 truncate tabular-nums">
                      {items.map((i) => i.name).join(', ')} · {mealP}g P / {mealC}g C / {mealF}g F
                    </p>
                  ) : (
                    <p className="text-xs text-[#9CA3AF] dark:text-[#6B7280] mt-1">
                      Nothing logged yet
                    </p>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onOpenLogSheet(section.key)}
                  aria-label={`Add food to ${section.label}`}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-rose-50 dark:hover:bg-rose-500/20 text-[#111827] dark:text-white hover:text-[#E11D48] dark:hover:text-[#FF375F] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
