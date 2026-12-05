import React, {useState} from 'react';
import {Check, Pencil, Plus, Trash2, X} from 'lucide-react';
import type {FoodEntry, MealType, NutritionGoals} from '../types/nutrition';
import {formatShortTime} from '../utils/date';

interface FoodDiaryViewProps {
  dayFoodEntries: FoodEntry[];
  goals: NutritionGoals;
  onOpenLogSheet: (mealType: MealType) => void;
  onUpdateFood: (id: string, patch: Partial<Omit<FoodEntry, 'id'>>) => void;
  onDeleteFood: (id: string) => void;
}

const MEAL_GROUPS: Array<{key: MealType; title: string}> = [
  {key: 'breakfast', title: 'Breakfast'},
  {key: 'lunch', title: 'Lunch'},
  {key: 'dinner', title: 'Dinner'},
  {key: 'snacks', title: 'Snacks'},
];

export const FoodDiaryView: React.FC<FoodDiaryViewProps> = ({
  dayFoodEntries,
  goals,
  onOpenLogSheet,
  onUpdateFood,
  onDeleteFood,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({
    name: '',
    servingLabel: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    mealType: 'breakfast' as MealType,
  });

  const totals = dayFoodEntries.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
      fiber: acc.fiber + (item.fiber ?? 0),
    }),
    {calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0},
  );

  const startEditing = (entry: FoodEntry) => {
    setEditingId(entry.id);
    setEditDraft({
      name: entry.name,
      servingLabel: entry.servingLabel,
      calories: String(entry.calories),
      protein: String(entry.protein),
      carbs: String(entry.carbs),
      fat: String(entry.fat),
      mealType: entry.mealType,
    });
  };

  const saveEdit = (id: string) => {
    const cleanName = editDraft.name.trim();
    if (!cleanName) return;
    onUpdateFood(id, {
      name: cleanName,
      servingLabel: editDraft.servingLabel.trim() || '1 serving',
      calories: Math.max(0, Math.round(Number(editDraft.calories) || 0)),
      protein: Math.max(0, Math.round((Number(editDraft.protein) || 0) * 10) / 10),
      carbs: Math.max(0, Math.round((Number(editDraft.carbs) || 0) * 10) / 10),
      fat: Math.max(0, Math.round((Number(editDraft.fat) || 0) * 10) / 10),
      mealType: editDraft.mealType,
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <section
        aria-label="Daily Nutrition Totals"
        className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-5 sm:p-6"
      >
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <div>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Calories</p>
            <p className="text-xl font-bold text-[#111827] dark:text-white tabular-nums mt-0.5">
              {Math.round(totals.calories).toLocaleString()}
              <span className="text-xs font-normal text-[#6B7280] dark:text-[#9CA3AF] ml-1">
                / {goals.dailyCalories.toLocaleString()}
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[#2563EB] dark:text-blue-400 font-medium">Protein</p>
            <p className="text-xl font-bold text-[#111827] dark:text-white tabular-nums mt-0.5">
              {Math.round(totals.protein * 10) / 10}g
              <span className="text-xs font-normal text-[#6B7280] dark:text-[#9CA3AF] ml-1">
                / {goals.proteinG}g
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[#D97706] dark:text-amber-400 font-medium">Carbs</p>
            <p className="text-xl font-bold text-[#111827] dark:text-white tabular-nums mt-0.5">
              {Math.round(totals.carbs * 10) / 10}g
              <span className="text-xs font-normal text-[#6B7280] dark:text-[#9CA3AF] ml-1">
                / {goals.carbsG}g
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[#059669] dark:text-emerald-400 font-medium">Fat</p>
            <p className="text-xl font-bold text-[#111827] dark:text-white tabular-nums mt-0.5">
              {Math.round(totals.fat * 10) / 10}g
              <span className="text-xs font-normal text-[#6B7280] dark:text-[#9CA3AF] ml-1">
                / {goals.fatG}g
              </span>
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Fiber</p>
            <p className="text-xl font-bold text-[#111827] dark:text-white tabular-nums mt-0.5">
              {Math.round(totals.fiber * 10) / 10}g
              <span className="text-xs font-normal text-[#6B7280] dark:text-[#9CA3AF] ml-1">
                / 28g
              </span>
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {MEAL_GROUPS.map((group) => {
          const items = dayFoodEntries.filter((e) => e.mealType === group.key);
          const groupCals = items.reduce((s, i) => s + i.calories, 0);
          const groupProtein = Math.round(items.reduce((s, i) => s + i.protein, 0) * 10) / 10;

          return (
            <section
              key={group.key}
              aria-label={group.title}
              className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] overflow-hidden flex flex-col"
            >
              <div className="px-5 py-4 flex items-center justify-between gap-3 border-b border-slate-100 dark:border-white/[0.08]">
                <div>
                  <h2 className="text-base font-bold text-[#111827] dark:text-white">
                    {group.title}
                  </h2>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums mt-0.5">
                    {Math.round(groupCals).toLocaleString()} kcal · {groupProtein}g protein
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenLogSheet(group.key)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-rose-50 dark:hover:bg-rose-500/20 text-xs font-semibold text-[#111827] dark:text-white hover:text-[#E11D48] dark:hover:text-[#FF375F] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Food</span>
                </button>
              </div>

              {items.length === 0 ? (
                <div className="px-5 py-8 text-center">
                  <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                    No {group.title.toLowerCase()} logged yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenLogSheet(group.key)}
                    className="mt-2 min-h-[44px] px-4 text-xs font-semibold text-[#E11D48] dark:text-[#FF375F] hover:text-[#BE123C] dark:hover:text-rose-300 cursor-pointer"
                  >
                    Search, scan, or enter manually
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-white/[0.08]">
                  {items.map((entry) => {
                    const isEditing = editingId === entry.id;
                    if (isEditing) {
                      return (
                        <li
                          key={entry.id}
                          className="p-4 bg-slate-50/70 dark:bg-white/[0.03] space-y-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              value={editDraft.name}
                              onChange={(e) => setEditDraft((d) => ({...d, name: e.target.value}))}
                              placeholder="Meal name"
                              className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#2C2C2E] border border-slate-200 dark:border-white/10 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30"
                            />
                            <input
                              type="text"
                              value={editDraft.servingLabel}
                              onChange={(e) =>
                                setEditDraft((d) => ({...d, servingLabel: e.target.value}))
                              }
                              placeholder="Serving size"
                              className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#2C2C2E] border border-slate-200 dark:border-white/10 text-sm text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30"
                            />
                          </div>
                          <div className="grid grid-cols-4 gap-2">
                            {(
                              [
                                ['calories', 'kcal'],
                                ['protein', 'P (g)'],
                                ['carbs', 'C (g)'],
                                ['fat', 'F (g)'],
                              ] as const
                            ).map(([field, label]) => (
                              <label key={field} className="block">
                                <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                                  {label}
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  step={field === 'calories' ? '1' : '0.1'}
                                  value={editDraft[field]}
                                  onChange={(e) =>
                                    setEditDraft((d) => ({...d, [field]: e.target.value}))
                                  }
                                  className="mt-1 w-full min-h-[40px] px-2.5 rounded-xl bg-white dark:bg-[#2C2C2E] border border-slate-200 dark:border-white/10 text-sm tabular-nums text-[#111827] dark:text-white"
                                />
                              </label>
                            ))}
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:bg-slate-200/70 dark:hover:bg-white/10 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => saveEdit(entry.id)}
                              className="min-h-[40px] px-4 rounded-xl bg-[#111827] dark:bg-white text-white dark:text-[#111827] text-xs font-medium hover:bg-slate-800 dark:hover:bg-slate-200 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Save
                            </button>
                          </div>
                        </li>
                      );
                    }

                    const sourceLabel =
                      entry.source === 'ai'
                        ? 'AI Scan'
                        : entry.source === 'manual'
                          ? 'Manual'
                          : 'Library';

                    return (
                      <li
                        key={entry.id}
                        className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-white/[0.03] transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#111827] dark:text-white truncate">
                            {entry.name}
                          </p>
                          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 tabular-nums">
                            {entry.servingLabel} · {formatShortTime(entry.timestamp)} · {sourceLabel}
                          </p>
                          <p className="text-xs text-[#4B5563] dark:text-[#D1D5DB] mt-1 tabular-nums">
                            <span className="text-[#2563EB] dark:text-blue-400 font-medium">
                              {entry.protein}g P
                            </span>
                            <span className="mx-1.5 text-slate-300 dark:text-white/20">/</span>
                            <span className="text-[#D97706] dark:text-amber-400 font-medium">
                              {entry.carbs}g C
                            </span>
                            <span className="mx-1.5 text-slate-300 dark:text-white/20">/</span>
                            <span className="text-[#059669] dark:text-emerald-400 font-medium">
                              {entry.fat}g F
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-sm font-bold text-[#111827] dark:text-white tabular-nums mr-1.5">
                            {entry.calories}
                            <span className="text-[11px] font-normal text-[#6B7280] dark:text-[#9CA3AF] ml-0.5">
                              kcal
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => startEditing(entry)}
                            aria-label={`Edit ${entry.name}`}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteFood(entry.id)}
                            aria-label={`Delete ${entry.name}`}
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#DC2626] dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
