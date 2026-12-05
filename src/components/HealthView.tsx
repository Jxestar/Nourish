import React, {useState} from 'react';
import {
  Activity,
  Check,
  ChevronRight,
  Flame,
  Footprints,
  HeartPulse,
  Moon,
  Pencil,
  Scale,
} from 'lucide-react';
import type {HealthDayMetrics} from '../types/nutrition';
import {formatShortTime, getLastNDays} from '../utils/date';
import {MiniSparkline} from './RingProgress';

interface HealthViewProps {
  selectedDate: string;
  dayHealth: HealthDayMetrics | undefined;
  healthMetricsMap: Record<string, HealthDayMetrics>;
  includeActiveCaloriesInBudget: boolean;
  onUpsertHealth: (date: string, patch: Partial<HealthDayMetrics>) => void;
  onOpenSettings: () => void;
}

type EditableMetricField =
  | 'activeCalories'
  | 'steps'
  | 'weightKg'
  | 'restingHeartRate'
  | 'sleepHours';

export const HealthView: React.FC<HealthViewProps> = ({
  selectedDate,
  dayHealth,
  healthMetricsMap,
  includeActiveCaloriesInBudget,
  onUpsertHealth,
  onOpenSettings,
}) => {
  const [editingField, setEditingField] = useState<EditableMetricField | null>(null);
  const [metricInput, setMetricInput] = useState('');

  const last7Days = getLastNDays(7, selectedDate);
  const getSeries = (field: EditableMetricField, fallback: number) =>
    last7Days.map((d) => healthMetricsMap[d.key]?.[field] ?? fallback);

  const startMetricEdit = (field: EditableMetricField, currentVal: number) => {
    setEditingField(field);
    setMetricInput(String(currentVal));
  };

  const saveMetricEdit = (field: EditableMetricField) => {
    const num = Number.parseFloat(metricInput);
    if (Number.isNaN(num) || num < 0) return;
    const rounded =
      field === 'weightKg' || field === 'sleepHours'
        ? Math.round(num * 10) / 10
        : Math.round(num);
    onUpsertHealth(selectedDate, {
      [field]: rounded,
      source: 'manual',
    });
    setEditingField(null);
  };

  const metricCards: Array<{
    field: EditableMetricField;
    label: string;
    unit: string;
    value: number;
    formatted: string;
    color: string;
    icon: React.ReactNode;
    series: number[];
    step: string;
  }> = [
    {
      field: 'activeCalories',
      label: 'Active Energy',
      unit: 'kcal',
      value: dayHealth?.activeCalories ?? 0,
      formatted: dayHealth ? dayHealth.activeCalories.toLocaleString() : '—',
      color: '#FF2D55',
      icon: <Flame className="w-4 h-4 text-[#FF2D55]" />,
      series: getSeries('activeCalories', 0),
      step: '10',
    },
    {
      field: 'steps',
      label: 'Steps',
      unit: 'steps',
      value: dayHealth?.steps ?? 0,
      formatted: dayHealth ? dayHealth.steps.toLocaleString() : '—',
      color: '#D97706',
      icon: <Footprints className="w-4 h-4 text-[#D97706] dark:text-amber-400" />,
      series: getSeries('steps', 0),
      step: '100',
    },
    {
      field: 'weightKg',
      label: 'Body Weight',
      unit: 'kg',
      value: dayHealth?.weightKg ?? 0,
      formatted: dayHealth ? dayHealth.weightKg.toFixed(1) : '—',
      color: '#2563EB',
      icon: <Scale className="w-4 h-4 text-[#2563EB] dark:text-blue-400" />,
      series: getSeries('weightKg', 0),
      step: '0.1',
    },
    {
      field: 'restingHeartRate',
      label: 'Resting Heart Rate',
      unit: 'bpm',
      value: dayHealth?.restingHeartRate ?? 0,
      formatted: dayHealth ? String(dayHealth.restingHeartRate) : '—',
      color: '#E11D48',
      icon: <HeartPulse className="w-4 h-4 text-[#E11D48] dark:text-[#FF375F]" />,
      series: getSeries('restingHeartRate', 0),
      step: '1',
    },
    {
      field: 'sleepHours',
      label: 'Sleep Duration',
      unit: 'hr',
      value: dayHealth?.sleepHours ?? 0,
      formatted: dayHealth ? dayHealth.sleepHours.toFixed(1) : '—',
      color: '#059669',
      icon: <Moon className="w-4 h-4 text-[#059669] dark:text-emerald-400" />,
      series: getSeries('sleepHours', 0),
      step: '0.1',
    },
  ];

  const provenanceText = dayHealth
    ? `${
        dayHealth.source === 'apple_health_xml'
          ? 'Apple Health XML'
          : dayHealth.source === 'csv'
            ? 'Health CSV Import'
            : dayHealth.source === 'manual'
              ? 'Manual Override'
              : 'Sample Dataset'
      } · Updated ${formatShortTime(dayHealth.lastSyncedAt)}`
    : 'Not synced for this date';

  return (
    <div className="space-y-6">
      <section
        aria-label="Apple Health Status"
        className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-500/15 text-[#E11D48] dark:text-[#FF375F] flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#111827] dark:text-white">
              Apple Health Metrics
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
              {provenanceText} · Active burn{' '}
              {includeActiveCaloriesInBudget ? 'included in' : 'excluded from'} calorie budget
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="min-h-[44px] px-4 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-slate-200/80 dark:hover:bg-[#3A3A3C] text-xs font-semibold text-[#111827] dark:text-white inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Sync in Settings</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </section>

      <section aria-label="Synced Health Metrics" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
          <h3 className="text-base font-bold text-[#111827] dark:text-white">
            7-Day Biometric Trends
          </h3>
          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Tap the edit icon on any card to update today&apos;s reading
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {metricCards.map((card) => {
            const isEditing = editingField === card.field;
            return (
              <div
                key={card.field}
                className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {card.icon}
                    <span className="text-sm font-semibold text-[#111827] dark:text-white">
                      {card.label}
                    </span>
                  </div>
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => startMetricEdit(card.field, card.value)}
                      aria-label={`Edit ${card.label}`}
                      className="min-h-[36px] min-w-[36px] -mr-1.5 -mt-1.5 flex items-center justify-center rounded-xl text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      step={card.step}
                      value={metricInput}
                      onChange={(e) => setMetricInput(e.target.value)}
                      className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-base font-bold tabular-nums text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30"
                    />
                    <button
                      type="button"
                      onClick={() => saveMetricEdit(card.field)}
                      aria-label={`Save ${card.label}`}
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-[#111827] dark:bg-white text-white dark:text-[#111827] flex items-center justify-center cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold text-[#111827] dark:text-white tabular-nums">
                      {card.formatted}
                    </span>
                    <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">{card.unit}</span>
                  </div>
                )}

                <MiniSparkline values={card.series} color={card.color} height={36} />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
