import {useCallback, useEffect, useState} from 'react';
import {FOOD_DATABASE} from '../data/foodDatabase';
import type {
  CalculatedNutritionPlan,
  FoodCatalogItem,
  FoodEntry,
  HealthDayMetrics,
  NourishState,
  NutritionGoals,
  UserProfile,
  WaterEntry,
  WaterReminderSettings,
} from '../types/nutrition';
import {generateSampleAppleHealthMetrics} from '../utils/appleHealthParser';
import {getTodayKey} from '../utils/date';

const STORAGE_KEY = 'nourish_ios_tracker_v1';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function createDefaultProfile(): UserProfile {
  return {
    name: '',
    age: 28,
    sex: 'unspecified',
    heightCm: 173,
    weightKg: 71,
    targetWeightKg: undefined,
    activityLevel: 'moderate',
    goal: 'maintain_weight',
    onboardingCompleted: false,
  };
}

function createInitialState(): NourishState {
  const today = getTodayKey();
  const now = new Date();
  const morningIso = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 25).toISOString();
  const midMorningIso = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    10,
    40,
  ).toISOString();
  const lunchIso = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 50).toISOString();

  return {
    version: 2,
    profile: createDefaultProfile(),
    foodEntries: [
      {
        id: makeId('meal'),
        date: today,
        mealType: 'breakfast',
        name: 'Greek Yogurt & Berry Bowl',
        servingLabel: '1 bowl (260 g)',
        calories: 235,
        protein: 21.5,
        carbs: 26.4,
        fat: 4.5,
        fiber: 3.8,
        source: 'search',
        timestamp: morningIso,
      },
      {
        id: makeId('meal'),
        date: today,
        mealType: 'breakfast',
        name: 'Iced Oat Milk Latte',
        servingLabel: '12 fl oz',
        calories: 135,
        protein: 3.5,
        carbs: 18.2,
        fat: 5.2,
        fiber: 1.5,
        source: 'search',
        timestamp: morningIso,
      },
      {
        id: makeId('meal'),
        date: today,
        mealType: 'lunch',
        name: 'Mediterranean Grilled Chicken Bowl',
        servingLabel: '1 bowl (410 g)',
        calories: 540,
        protein: 44.2,
        carbs: 49.5,
        fat: 18.2,
        fiber: 8.6,
        source: 'search',
        timestamp: lunchIso,
      },
      {
        id: makeId('meal'),
        date: today,
        mealType: 'snacks',
        name: 'Raw Roasted Almonds',
        servingLabel: '1 oz (28 g)',
        calories: 164,
        protein: 6,
        carbs: 6.1,
        fat: 14.2,
        fiber: 3.5,
        source: 'search',
        timestamp: midMorningIso,
      },
    ],
    favorites: [
      FOOD_DATABASE[4],
      FOOD_DATABASE[35],
      FOOD_DATABASE[34],
      FOOD_DATABASE[48],
    ].filter(Boolean),
    waterEntries: [
      {
        id: makeId('water'),
        date: today,
        amountMl: 350,
        label: 'Morning glass',
        timestamp: morningIso,
      },
      {
        id: makeId('water'),
        date: today,
        amountMl: 500,
        label: 'Water bottle',
        timestamp: midMorningIso,
      },
      {
        id: makeId('water'),
        date: today,
        amountMl: 250,
        label: 'With lunch',
        timestamp: lunchIso,
      },
    ],
    waterSettings: {
      enabled: true,
      intervalMinutes: 60,
      startHour: 8,
      endHour: 21,
      unit: 'ml',
      dailyGoalMl: 2500,
      lastNotifiedAt: Date.now(),
      snoozedUntil: null,
    },
    healthMetrics: generateSampleAppleHealthMetrics(today),
    goals: {
      dailyCalories: 2150,
      proteinG: 150,
      carbsG: 225,
      fatG: 70,
      includeActiveCaloriesInBudget: true,
    },
  };
}

function loadState(): NourishState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<NourishState>;
    const fallback = createInitialState();
    return {
      version: 2,
      profile: {
        ...fallback.profile,
        ...(parsed.profile ?? {}),
      },
      foodEntries: Array.isArray(parsed.foodEntries) ? parsed.foodEntries : fallback.foodEntries,
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : fallback.favorites,
      waterEntries: Array.isArray(parsed.waterEntries)
        ? parsed.waterEntries
        : fallback.waterEntries,
      waterSettings: {...fallback.waterSettings, ...(parsed.waterSettings ?? {})},
      healthMetrics:
        parsed.healthMetrics && typeof parsed.healthMetrics === 'object'
          ? parsed.healthMetrics
          : fallback.healthMetrics,
      goals: {...fallback.goals, ...(parsed.goals ?? {})},
    };
  } catch {
    return createInitialState();
  }
}

export function useNourishStore() {
  const [state, setState] = useState<NourishState>(() => loadState());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [state]);

  const applyOnboardingPlan = useCallback(
    (profileData: Omit<UserProfile, 'onboardingCompleted'>, plan?: CalculatedNutritionPlan) => {
      const today = getTodayKey();
      setState((prev) => {
        const existingToday = prev.healthMetrics[today];
        return {
          ...prev,
          profile: {
            ...profileData,
            onboardingCompleted: true,
            lastAiPlan: plan ?? prev.profile.lastAiPlan,
          },
          goals: plan
            ? {
                ...prev.goals,
                dailyCalories: plan.dailyCalories,
                proteinG: plan.proteinG,
                carbsG: plan.carbsG,
                fatG: plan.fatG,
              }
            : prev.goals,
          waterSettings: plan
            ? {
                ...prev.waterSettings,
                dailyGoalMl: plan.dailyWaterMl,
              }
            : prev.waterSettings,
          healthMetrics: {
            ...prev.healthMetrics,
            [today]: {
              date: today,
              activeCalories: existingToday?.activeCalories ?? 450,
              steps: existingToday?.steps ?? 8200,
              weightKg: profileData.weightKg,
              restingHeartRate: existingToday?.restingHeartRate ?? 60,
              sleepHours: existingToday?.sleepHours ?? 7.5,
              source: existingToday?.source ?? 'manual',
              lastSyncedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [],
  );

  const skipOnboarding = useCallback(() => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        onboardingCompleted: true,
      },
    }));
  }, []);

  const reopenOnboarding = useCallback(() => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        onboardingCompleted: false,
      },
    }));
  }, []);

  const addFoodEntries = useCallback((entries: Array<Omit<FoodEntry, 'id' | 'timestamp'>>) => {
    const nowIso = new Date().toISOString();
    const withIds: FoodEntry[] = entries.map((item) => ({
      ...item,
      id: makeId('meal'),
      timestamp: nowIso,
    }));
    setState((prev) => ({
      ...prev,
      foodEntries: [...withIds, ...prev.foodEntries],
    }));
  }, []);

  const updateFoodEntry = useCallback((id: string, patch: Partial<Omit<FoodEntry, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      foodEntries: prev.foodEntries.map((item) => (item.id === id ? {...item, ...patch} : item)),
    }));
  }, []);

  const deleteFoodEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      foodEntries: prev.foodEntries.filter((item) => item.id !== id),
    }));
  }, []);

  const toggleFavorite = useCallback((item: FoodCatalogItem) => {
    setState((prev) => {
      const exists = prev.favorites.some(
        (f) => f.id === item.id || f.name.toLowerCase() === item.name.toLowerCase(),
      );
      return {
        ...prev,
        favorites: exists
          ? prev.favorites.filter(
              (f) => f.id !== item.id && f.name.toLowerCase() !== item.name.toLowerCase(),
            )
          : [item, ...prev.favorites],
      };
    });
  }, []);

  const addWater = useCallback((date: string, amountMl: number, label = 'Quick add') => {
    if (amountMl <= 0) return;
    const entry: WaterEntry = {
      id: makeId('water'),
      date,
      amountMl: Math.round(amountMl),
      label,
      timestamp: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      waterEntries: [entry, ...prev.waterEntries],
      waterSettings: {
        ...prev.waterSettings,
        lastNotifiedAt: Date.now(),
        snoozedUntil: null,
      },
    }));
  }, []);

  const deleteWaterEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      waterEntries: prev.waterEntries.filter((w) => w.id !== id),
    }));
  }, []);

  const undoLastWaterForDate = useCallback((date: string) => {
    setState((prev) => {
      const idx = prev.waterEntries.findIndex((w) => w.date === date);
      if (idx === -1) return prev;
      const next = [...prev.waterEntries];
      next.splice(idx, 1);
      return {...prev, waterEntries: next};
    });
  }, []);

  const updateWaterSettings = useCallback((patch: Partial<WaterReminderSettings>) => {
    setState((prev) => ({
      ...prev,
      waterSettings: {...prev.waterSettings, ...patch},
    }));
  }, []);

  const snoozeWaterReminder = useCallback((minutes = 15) => {
    setState((prev) => ({
      ...prev,
      waterSettings: {
        ...prev.waterSettings,
        snoozedUntil: Date.now() + minutes * 60 * 1000,
      },
    }));
  }, []);

  const markReminderNotified = useCallback(() => {
    setState((prev) => ({
      ...prev,
      waterSettings: {
        ...prev.waterSettings,
        lastNotifiedAt: Date.now(),
        snoozedUntil: null,
      },
    }));
  }, []);

  const upsertHealthMetrics = useCallback((date: string, patch: Partial<HealthDayMetrics>) => {
    setState((prev) => {
      const existing: HealthDayMetrics = prev.healthMetrics[date] ?? {
        date,
        activeCalories: 0,
        steps: 0,
        weightKg: prev.profile.weightKg || 71.0,
        restingHeartRate: 60,
        sleepHours: 7.5,
        source: 'manual',
        lastSyncedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        healthMetrics: {
          ...prev.healthMetrics,
          [date]: {
            ...existing,
            ...patch,
            date,
            lastSyncedAt: new Date().toISOString(),
          },
        },
      };
    });
  }, []);

  const mergeHealthMetricsMap = useCallback((days: Record<string, HealthDayMetrics>) => {
    setState((prev) => ({
      ...prev,
      healthMetrics: {
        ...prev.healthMetrics,
        ...days,
      },
    }));
  }, []);

  const updateGoals = useCallback((patch: Partial<NutritionGoals>) => {
    setState((prev) => ({
      ...prev,
      goals: {...prev.goals, ...patch},
    }));
  }, []);

  const importBackupJSON = useCallback((rawJson: string): {ok: boolean; message: string} => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<NourishState>;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.foodEntries)) {
        return {ok: false, message: 'That file does not match the Nourish backup format.'};
      }
      const fallback = createInitialState();
      setState({
        version: 2,
        profile: {
          ...fallback.profile,
          onboardingCompleted: true,
          ...(parsed.profile ?? {}),
        },
        foodEntries: parsed.foodEntries,
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : fallback.favorites,
        waterEntries: Array.isArray(parsed.waterEntries) ? parsed.waterEntries : [],
        waterSettings: {...fallback.waterSettings, ...(parsed.waterSettings ?? {})},
        healthMetrics:
          parsed.healthMetrics && typeof parsed.healthMetrics === 'object'
            ? parsed.healthMetrics
            : {},
        goals: {...fallback.goals, ...(parsed.goals ?? {})},
      });
      return {ok: true, message: 'Backup restored to this device.'};
    } catch {
      return {ok: false, message: 'Could not read JSON backup file.'};
    }
  }, []);

  const resetAllData = useCallback(() => {
    setState(createInitialState());
  }, []);

  return {
    state,
    applyOnboardingPlan,
    skipOnboarding,
    reopenOnboarding,
    addFoodEntries,
    updateFoodEntry,
    deleteFoodEntry,
    toggleFavorite,
    addWater,
    deleteWaterEntry,
    undoLastWaterForDate,
    updateWaterSettings,
    snoozeWaterReminder,
    markReminderNotified,
    upsertHealthMetrics,
    mergeHealthMetricsMap,
    updateGoals,
    importBackupJSON,
    resetAllData,
  };
}
