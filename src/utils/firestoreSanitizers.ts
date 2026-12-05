import type {
  CalculatedNutritionPlan,
  FoodCatalogItem,
  FoodEntry,
  HealthDayMetrics,
  NutritionGoals,
  UserProfile,
  WaterEntry,
  WaterReminderSettings,
} from '../types/nutrition';

const VALID_ID_CHARS = /[^a-zA-Z0-9_-]/g;
const DATE_KEY_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

const VALID_SEX = new Set(['female', 'male', 'unspecified']);
const VALID_ACTIVITY = new Set(['sedentary', 'light', 'moderate', 'active', 'athlete']);
const VALID_GOAL = new Set([
  'lose_weight',
  'maintain_weight',
  'gain_muscle',
  'gain_weight',
  'recomposition',
]);
const VALID_MEAL_TYPE = new Set(['breakfast', 'lunch', 'dinner', 'snacks']);
const VALID_FOOD_SOURCE = new Set(['search', 'manual', 'ai']);
const VALID_HEALTH_SOURCE = new Set(['apple_health_xml', 'csv', 'manual', 'sample']);
const VALID_FOOD_CATEGORY = new Set([
  'Breakfast',
  'Protein',
  'Grains',
  'Produce',
  'Dairy',
  'Meals',
  'Snacks',
  'Drinks',
]);

function clamp(value: number, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function clampString(value: unknown, maxLen: number, fallback = ''): string {
  const raw = typeof value === 'string' ? value.trim() : fallback;
  const result = raw.length > 0 ? raw : fallback;
  return result.slice(0, maxLen);
}

export function sanitizeDocId(rawId: string, prefix: string): string {
  const cleaned = String(rawId || '')
    .replace(VALID_ID_CHARS, '_')
    .slice(0, 128);
  if (cleaned.length > 0) return cleaned;
  return `${prefix}_${Date.now()}`;
}

export function sanitizeDateKey(dateStr: string): string {
  if (typeof dateStr === 'string' && DATE_KEY_RE.test(dateStr)) {
    return dateStr;
  }
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function sanitizeIsoTimestamp(iso: unknown): string {
  const str = typeof iso === 'string' && iso.length >= 10 ? iso.slice(0, 40) : new Date().toISOString();
  return str;
}

export function sanitizeAiPlan(plan: CalculatedNutritionPlan): Record<string, unknown> {
  const safeTips = Array.isArray(plan.tips)
    ? plan.tips
        .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        .slice(0, 3)
        .map((t) => t.trim().slice(0, 200))
    : [];

  return {
    dailyCalories: Math.round(clamp(plan.dailyCalories, 1000, 8000, 2000)),
    proteinG: Math.round(clamp(plan.proteinG, 20, 500, 140)),
    carbsG: Math.round(clamp(plan.carbsG, 20, 1000, 220)),
    fatG: Math.round(clamp(plan.fatG, 15, 300, 65)),
    dailyWaterMl: Math.round(clamp(plan.dailyWaterMl, 1000, 8000, 2500)),
    estimatedBmr: Math.round(clamp(plan.estimatedBmr, 700, 6000, 1600)),
    estimatedTdee: Math.round(clamp(plan.estimatedTdee, 1000, 8000, 2200)),
    weeklyPaceLabel: clampString(plan.weeklyPaceLabel, 80, 'Balanced daily target'),
    rationale: clampString(plan.rationale, 500, 'Personalized daily targets.'),
    tips: safeTips,
    calculatedAt: sanitizeIsoTimestamp(plan.calculatedAt),
  };
}

export function sanitizeProfile(profile: UserProfile): Record<string, unknown> {
  const out: Record<string, unknown> = {
    name: typeof profile.name === 'string' ? profile.name.trim().slice(0, 80) : '',
    age: Math.round(clamp(profile.age, 13, 110, 28)),
    sex: VALID_SEX.has(profile.sex) ? profile.sex : 'unspecified',
    heightCm: Math.round(clamp(profile.heightCm, 100, 250, 173) * 10) / 10,
    weightKg: Math.round(clamp(profile.weightKg, 30, 300, 71) * 10) / 10,
    activityLevel: VALID_ACTIVITY.has(profile.activityLevel) ? profile.activityLevel : 'moderate',
    goal: VALID_GOAL.has(profile.goal) ? profile.goal : 'maintain_weight',
    onboardingCompleted: Boolean(profile.onboardingCompleted),
  };

  if (
    typeof profile.targetWeightKg === 'number' &&
    Number.isFinite(profile.targetWeightKg) &&
    profile.targetWeightKg >= 30 &&
    profile.targetWeightKg <= 300
  ) {
    out.targetWeightKg = Math.round(profile.targetWeightKg * 10) / 10;
  }

  if (profile.lastAiPlan) {
    out.lastAiPlan = sanitizeAiPlan(profile.lastAiPlan);
  }

  return out;
}

export function sanitizeGoals(goals: NutritionGoals): Record<string, unknown> {
  return {
    dailyCalories: Math.round(clamp(goals.dailyCalories, 0, 12000, 2150)),
    proteinG: Math.round(clamp(goals.proteinG, 0, 1000, 150)),
    carbsG: Math.round(clamp(goals.carbsG, 0, 2000, 225)),
    fatG: Math.round(clamp(goals.fatG, 0, 1000, 70)),
    includeActiveCaloriesInBudget: Boolean(goals.includeActiveCaloriesInBudget),
  };
}

export function sanitizeWaterSettings(ws: WaterReminderSettings): Record<string, unknown> {
  return {
    enabled: Boolean(ws.enabled),
    intervalMinutes: Math.round(clamp(ws.intervalMinutes, 15, 480, 60)),
    startHour: Math.round(clamp(ws.startHour, 0, 23, 8)),
    endHour: Math.round(clamp(ws.endHour, 0, 23, 21)),
    unit: ws.unit === 'oz' ? 'oz' : 'ml',
    dailyGoalMl: Math.round(clamp(ws.dailyGoalMl, 500, 10000, 2500)),
    lastNotifiedAt:
      typeof ws.lastNotifiedAt === 'number' && Number.isFinite(ws.lastNotifiedAt)
        ? ws.lastNotifiedAt
        : null,
    snoozedUntil:
      typeof ws.snoozedUntil === 'number' && Number.isFinite(ws.snoozedUntil)
        ? ws.snoozedUntil
        : null,
  };
}

export function sanitizeFoodEntryPayload(
  uid: string,
  entry: FoodEntry,
): Record<string, unknown> {
  const out: Record<string, unknown> = {
    userId: uid,
    date: sanitizeDateKey(entry.date),
    mealType: VALID_MEAL_TYPE.has(entry.mealType) ? entry.mealType : 'snacks',
    name: clampString(entry.name, 120, 'Food item'),
    servingLabel: clampString(entry.servingLabel, 80, '1 serving'),
    calories: Math.round(clamp(entry.calories, 0, 20000, 0)),
    protein: Math.round(clamp(entry.protein, 0, 1000, 0) * 10) / 10,
    carbs: Math.round(clamp(entry.carbs, 0, 2000, 0) * 10) / 10,
    fat: Math.round(clamp(entry.fat, 0, 1000, 0) * 10) / 10,
    source: VALID_FOOD_SOURCE.has(entry.source) ? entry.source : 'manual',
    timestamp: sanitizeIsoTimestamp(entry.timestamp),
  };

  if (typeof entry.fiber === 'number' && Number.isFinite(entry.fiber)) {
    out.fiber = Math.round(clamp(entry.fiber, 0, 500, 0) * 10) / 10;
  }

  return out;
}

export function sanitizeWaterEntryPayload(
  uid: string,
  entry: WaterEntry,
): Record<string, unknown> {
  return {
    userId: uid,
    date: sanitizeDateKey(entry.date),
    amountMl: Math.round(clamp(entry.amountMl, 1, 10000, 250)),
    label: clampString(entry.label, 80, 'Water'),
    timestamp: sanitizeIsoTimestamp(entry.timestamp),
  };
}

export function sanitizeHealthDayPayload(
  uid: string,
  day: HealthDayMetrics,
): Record<string, unknown> {
  const dateKey = sanitizeDateKey(day.date);
  const out: Record<string, unknown> = {
    userId: uid,
    date: dateKey,
    activeCalories: Math.round(clamp(day.activeCalories, 0, 20000, 0)),
    steps: Math.round(clamp(day.steps, 0, 200000, 0)),
    weightKg: Math.round(clamp(day.weightKg, 20, 400, 71) * 10) / 10,
    restingHeartRate: Math.round(clamp(day.restingHeartRate, 25, 220, 60)),
    sleepHours: Math.round(clamp(day.sleepHours, 0, 24, 7.5) * 10) / 10,
    source: VALID_HEALTH_SOURCE.has(day.source) ? day.source : 'manual',
    lastSyncedAt: sanitizeIsoTimestamp(day.lastSyncedAt),
  };

  if (typeof day.waterSyncedMl === 'number' && Number.isFinite(day.waterSyncedMl)) {
    out.waterSyncedMl = Math.round(clamp(day.waterSyncedMl, 0, 20000, 0));
  }

  return out;
}

export function sanitizeFavoriteFoodPayload(
  uid: string,
  item: FoodCatalogItem,
): Record<string, unknown> {
  const out: Record<string, unknown> = {
    userId: uid,
    name: clampString(item.name, 120, 'Favorite food'),
    servingLabel: clampString(item.servingLabel, 80, '1 serving'),
    calories: Math.round(clamp(item.calories, 0, 20000, 0)),
    protein: Math.round(clamp(item.protein, 0, 1000, 0) * 10) / 10,
    carbs: Math.round(clamp(item.carbs, 0, 2000, 0) * 10) / 10,
    fat: Math.round(clamp(item.fat, 0, 1000, 0) * 10) / 10,
    category: VALID_FOOD_CATEGORY.has(item.category) ? item.category : 'Meals',
  };

  if (typeof item.fiber === 'number' && Number.isFinite(item.fiber)) {
    out.fiber = Math.round(clamp(item.fiber, 0, 500, 0) * 10) / 10;
  }

  return out;
}
