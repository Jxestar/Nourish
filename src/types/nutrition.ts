export type AppTab = 'summary' | 'diary' | 'hydration' | 'health' | 'settings';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export type FoodSource = 'search' | 'manual' | 'ai';

export type FitnessGoal =
  | 'lose_weight'
  | 'maintain_weight'
  | 'gain_muscle'
  | 'gain_weight'
  | 'recomposition';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';

export type BiologicalSex = 'female' | 'male' | 'unspecified';

export interface CalculatedNutritionPlan {
  dailyCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  dailyWaterMl: number;
  estimatedBmr: number;
  estimatedTdee: number;
  weeklyPaceLabel: string;
  rationale: string;
  tips: string[];
  calculatedAt: string; // ISO
}

export interface UserProfile {
  name: string;
  age: number;
  sex: BiologicalSex;
  heightCm: number;
  weightKg: number;
  targetWeightKg?: number;
  activityLevel: ActivityLevel;
  goal: FitnessGoal;
  onboardingCompleted: boolean;
  lastAiPlan?: CalculatedNutritionPlan;
}

export interface FoodEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mealType: MealType;
  name: string;
  servingLabel: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  source: FoodSource;
  timestamp: string; // ISO
}

export interface FoodCatalogItem {
  id: string;
  name: string;
  servingLabel: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  category:
    | 'Breakfast'
    | 'Protein'
    | 'Grains'
    | 'Produce'
    | 'Dairy'
    | 'Meals'
    | 'Snacks'
    | 'Drinks';
}

export interface WaterEntry {
  id: string;
  date: string; // YYYY-MM-DD
  amountMl: number;
  label: string;
  timestamp: string; // ISO
}

export interface WaterReminderSettings {
  enabled: boolean;
  intervalMinutes: number;
  startHour: number; // 0-23
  endHour: number; // 0-23
  unit: 'ml' | 'oz';
  dailyGoalMl: number;
  lastNotifiedAt: number | null; // epoch ms
  snoozedUntil: number | null; // epoch ms
}

export type HealthSource = 'apple_health_xml' | 'csv' | 'manual' | 'sample';

export interface HealthDayMetrics {
  date: string; // YYYY-MM-DD
  activeCalories: number;
  steps: number;
  weightKg: number;
  restingHeartRate: number;
  sleepHours: number;
  waterSyncedMl?: number;
  source: HealthSource;
  lastSyncedAt: string; // ISO
}

export interface NutritionGoals {
  dailyCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  includeActiveCaloriesInBudget: boolean;
}

export interface NourishState {
  version: number;
  profile: UserProfile;
  foodEntries: FoodEntry[];
  favorites: FoodCatalogItem[];
  waterEntries: WaterEntry[];
  waterSettings: WaterReminderSettings;
  healthMetrics: Record<string, HealthDayMetrics>;
  goals: NutritionGoals;
}

export interface AnalyzedMealItem {
  name: string;
  servingLabel: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
}
