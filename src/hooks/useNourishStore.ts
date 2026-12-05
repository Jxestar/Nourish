import {useCallback, useEffect, useRef, useState} from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {useFirebaseAuth} from '../contexts/FirebaseContext';
import {FOOD_DATABASE} from '../data/foodDatabase';
import {db, handleFirestoreError, OperationType} from '../firebase';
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
import {
  sanitizeDateKey,
  sanitizeDocId,
  sanitizeFavoriteFoodPayload,
  sanitizeFoodEntryPayload,
  sanitizeGoals,
  sanitizeHealthDayPayload,
  sanitizeProfile,
  sanitizeWaterEntryPayload,
  sanitizeWaterSettings,
} from '../utils/firestoreSanitizers';

const STORAGE_KEY = 'nourish_ios_tracker_v1';

export type CloudSyncStatus = 'local' | 'syncing' | 'synced' | 'error';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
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
  const {user, authReady} = useFirebaseAuth();
  const [state, setState] = useState<NourishState>(() => loadState());
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('local');
  const [fatalFirestoreError, setFatalFirestoreError] = useState<Error | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;

  const cloudReadyRef = useRef(false);
  const cloudHealthDatesRef = useRef<Set<string>>(new Set());
  const goalsDebounceRef = useRef<number | null>(null);
  const waterSettingsDebounceRef = useRef<number | null>(null);

  const activeUid = authReady && user?.emailVerified ? user.uid : null;

  const surfaceFirestoreError = useCallback(
    (error: unknown, operationType: OperationType, path: string | null) => {
      setCloudSyncStatus('error');
      try {
        handleFirestoreError(error, operationType, path);
      } catch (wrapped) {
        setFatalFirestoreError(
          wrapped instanceof Error ? wrapped : new Error(String(wrapped)),
        );
      }
    },
    [],
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [state]);

  // Real-time Firestore cloud sync when signed in with verified Google account
  useEffect(() => {
    if (!authReady) return;

    if (!activeUid) {
      cloudReadyRef.current = false;
      cloudHealthDatesRef.current = new Set();
      setCloudSyncStatus('local');
      return;
    }

    let cancelled = false;
    const unsubscribers: Array<() => void> = [];
    setCloudSyncStatus('syncing');

    const initAndSubscribe = async () => {
      const userDocPath = `users/${activeUid}`;
      const userDocRef = doc(db, 'users', activeUid);

      try {
        const userSnap = await getDoc(userDocRef);
        if (cancelled) return;

        if (!userSnap.exists()) {
          // First-time cloud sync: create parent user doc first to satisfy Master Gate
          const local = stateRef.current;
          const profileWithDisplayName: UserProfile = {
            ...local.profile,
            name: local.profile.name || user?.displayName?.split(' ')[0] || '',
          };

          try {
            await setDoc(userDocRef, {
              userId: activeUid,
              profile: sanitizeProfile(profileWithDisplayName),
              goals: sanitizeGoals(local.goals),
              waterSettings: sanitizeWaterSettings(local.waterSettings),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (createErr) {
            surfaceFirestoreError(createErr, OperationType.CREATE, userDocPath);
            return;
          }

          // Migrate existing local entries once into subcollections (bounded batch)
          try {
            const batch = writeBatch(db);
            for (const entry of local.foodEntries.slice(0, 60)) {
              const docId = sanitizeDocId(entry.id, 'meal');
              batch.set(doc(db, 'users', activeUid, 'foodEntries', docId), {
                ...sanitizeFoodEntryPayload(activeUid, entry),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            for (const entry of local.waterEntries.slice(0, 60)) {
              const docId = sanitizeDocId(entry.id, 'water');
              batch.set(doc(db, 'users', activeUid, 'waterEntries', docId), {
                ...sanitizeWaterEntryPayload(activeUid, entry),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            const healthDays = Object.values(local.healthMetrics).slice(0, 30);
            for (const day of healthDays) {
              const dateKey = sanitizeDateKey(day.date);
              batch.set(doc(db, 'users', activeUid, 'healthDays', dateKey), {
                ...sanitizeHealthDayPayload(activeUid, day),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              cloudHealthDatesRef.current.add(dateKey);
            }
            for (const fav of local.favorites.slice(0, 25)) {
              const favId = sanitizeDocId(fav.id, 'fav');
              batch.set(doc(db, 'users', activeUid, 'favorites', favId), {
                ...sanitizeFavoriteFoodPayload(activeUid, fav),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();
          } catch (batchErr) {
            surfaceFirestoreError(batchErr, OperationType.WRITE, `${userDocPath}/migration`);
            return;
          }
        }

        if (cancelled) return;
        cloudReadyRef.current = true;

        // 1. User settings/profile listener
        const unsubUser = onSnapshot(
          userDocRef,
          (snap) => {
            if (!snap.exists()) return;
            const data = snap.data() as {
              profile?: UserProfile;
              goals?: NutritionGoals;
              waterSettings?: WaterReminderSettings;
            };
            setState((prev) => ({
              ...prev,
              profile: data.profile ? {...prev.profile, ...data.profile} : prev.profile,
              goals: data.goals ? {...prev.goals, ...data.goals} : prev.goals,
              waterSettings: data.waterSettings
                ? {...prev.waterSettings, ...data.waterSettings}
                : prev.waterSettings,
            }));
            setCloudSyncStatus('synced');
          },
          (err) => surfaceFirestoreError(err, OperationType.GET, userDocPath),
        );
        unsubscribers.push(unsubUser);

        // 2. Food entries listener (scoped + bounded)
        const foodPath = `users/${activeUid}/foodEntries`;
        const foodQuery = query(
          collection(db, 'users', activeUid, 'foodEntries'),
          where('userId', '==', activeUid),
          limit(200),
        );
        const unsubFood = onSnapshot(
          foodQuery,
          (snap) => {
            const items: FoodEntry[] = snap.docs
              .map((d) => {
                const raw = d.data();
                return {
                  id: d.id,
                  date: String(raw.date),
                  mealType: raw.mealType,
                  name: String(raw.name),
                  servingLabel: String(raw.servingLabel),
                  calories: Number(raw.calories) || 0,
                  protein: Number(raw.protein) || 0,
                  carbs: Number(raw.carbs) || 0,
                  fat: Number(raw.fat) || 0,
                  ...(typeof raw.fiber === 'number' ? {fiber: raw.fiber} : {}),
                  source: raw.source,
                  timestamp: String(raw.timestamp),
                } as FoodEntry;
              })
              .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

            setState((prev) => ({...prev, foodEntries: items}));
            setCloudSyncStatus('synced');
          },
          (err) => surfaceFirestoreError(err, OperationType.LIST, foodPath),
        );
        unsubscribers.push(unsubFood);

        // 3. Water entries listener (scoped + bounded)
        const waterPath = `users/${activeUid}/waterEntries`;
        const waterQuery = query(
          collection(db, 'users', activeUid, 'waterEntries'),
          where('userId', '==', activeUid),
          limit(200),
        );
        const unsubWater = onSnapshot(
          waterQuery,
          (snap) => {
            const items: WaterEntry[] = snap.docs
              .map((d) => {
                const raw = d.data();
                return {
                  id: d.id,
                  date: String(raw.date),
                  amountMl: Number(raw.amountMl) || 0,
                  label: String(raw.label),
                  timestamp: String(raw.timestamp),
                };
              })
              .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

            setState((prev) => ({...prev, waterEntries: items}));
            setCloudSyncStatus('synced');
          },
          (err) => surfaceFirestoreError(err, OperationType.LIST, waterPath),
        );
        unsubscribers.push(unsubWater);

        // 4. Health days listener (scoped + bounded)
        const healthPath = `users/${activeUid}/healthDays`;
        const healthQuery = query(
          collection(db, 'users', activeUid, 'healthDays'),
          where('userId', '==', activeUid),
          limit(120),
        );
        const unsubHealth = onSnapshot(
          healthQuery,
          (snap) => {
            const map: Record<string, HealthDayMetrics> = {};
            const keys = new Set<string>();
            for (const d of snap.docs) {
              const raw = d.data();
              keys.add(d.id);
              map[d.id] = {
                date: String(raw.date || d.id),
                activeCalories: Number(raw.activeCalories) || 0,
                steps: Number(raw.steps) || 0,
                weightKg: Number(raw.weightKg) || 71,
                restingHeartRate: Number(raw.restingHeartRate) || 60,
                sleepHours: Number(raw.sleepHours) || 7.5,
                ...(typeof raw.waterSyncedMl === 'number'
                  ? {waterSyncedMl: raw.waterSyncedMl}
                  : {}),
                source: raw.source,
                lastSyncedAt: String(raw.lastSyncedAt),
              };
            }
            cloudHealthDatesRef.current = keys;
            setState((prev) => ({...prev, healthMetrics: map}));
            setCloudSyncStatus('synced');
          },
          (err) => surfaceFirestoreError(err, OperationType.LIST, healthPath),
        );
        unsubscribers.push(unsubHealth);

        // 5. Favorites listener (scoped + bounded)
        const favPath = `users/${activeUid}/favorites`;
        const favQuery = query(
          collection(db, 'users', activeUid, 'favorites'),
          where('userId', '==', activeUid),
          limit(100),
        );
        const unsubFav = onSnapshot(
          favQuery,
          (snap) => {
            const items: FoodCatalogItem[] = snap.docs.map((d) => {
              const raw = d.data();
              return {
                id: d.id,
                name: String(raw.name),
                servingLabel: String(raw.servingLabel),
                calories: Number(raw.calories) || 0,
                protein: Number(raw.protein) || 0,
                carbs: Number(raw.carbs) || 0,
                fat: Number(raw.fat) || 0,
                ...(typeof raw.fiber === 'number' ? {fiber: raw.fiber} : {}),
                category: raw.category,
              } as FoodCatalogItem;
            });
            setState((prev) => ({...prev, favorites: items}));
            setCloudSyncStatus('synced');
          },
          (err) => surfaceFirestoreError(err, OperationType.LIST, favPath),
        );
        unsubscribers.push(unsubFav);
      } catch (err) {
        if (!cancelled) {
          surfaceFirestoreError(err, OperationType.GET, userDocPath);
        }
      }
    };

    void initAndSubscribe();

    return () => {
      cancelled = true;
      cloudReadyRef.current = false;
      for (const unsub of unsubscribers) {
        unsub();
      }
      if (goalsDebounceRef.current) {
        window.clearTimeout(goalsDebounceRef.current);
        goalsDebounceRef.current = null;
      }
      if (waterSettingsDebounceRef.current) {
        window.clearTimeout(waterSettingsDebounceRef.current);
        waterSettingsDebounceRef.current = null;
      }
    };
  }, [activeUid, authReady, surfaceFirestoreError, user?.displayName]);

  const syncUserAccountFields = useCallback(
    async (fields: {
      profile?: UserProfile;
      goals?: NutritionGoals;
      waterSettings?: WaterReminderSettings;
    }) => {
      if (!activeUid || !cloudReadyRef.current) return;
      const path = `users/${activeUid}`;
      const payload: Record<string, unknown> = {updatedAt: serverTimestamp()};
      if (fields.profile) payload.profile = sanitizeProfile(fields.profile);
      if (fields.goals) payload.goals = sanitizeGoals(fields.goals);
      if (fields.waterSettings) payload.waterSettings = sanitizeWaterSettings(fields.waterSettings);
      try {
        await updateDoc(doc(db, 'users', activeUid), payload);
      } catch (err) {
        surfaceFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [activeUid, surfaceFirestoreError],
  );

  const syncHealthDayDoc = useCallback(
    async (day: HealthDayMetrics) => {
      if (!activeUid || !cloudReadyRef.current) return;
      const dateKey = sanitizeDateKey(day.date);
      const path = `users/${activeUid}/healthDays/${dateKey}`;
      const ref = doc(db, 'users', activeUid, 'healthDays', dateKey);
      const sanitized = sanitizeHealthDayPayload(activeUid, day);

      try {
        if (cloudHealthDatesRef.current.has(dateKey)) {
          const updatePayload: Record<string, unknown> = {
            activeCalories: sanitized.activeCalories,
            steps: sanitized.steps,
            weightKg: sanitized.weightKg,
            restingHeartRate: sanitized.restingHeartRate,
            sleepHours: sanitized.sleepHours,
            source: sanitized.source,
            lastSyncedAt: sanitized.lastSyncedAt,
            updatedAt: serverTimestamp(),
          };
          if ('waterSyncedMl' in sanitized) {
            updatePayload.waterSyncedMl = sanitized.waterSyncedMl;
          }
          await updateDoc(ref, updatePayload);
        } else {
          cloudHealthDatesRef.current.add(dateKey);
          await setDoc(ref, {
            ...sanitized,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        surfaceFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [activeUid, surfaceFirestoreError],
  );

  const applyOnboardingPlan = useCallback(
    (profileData: Omit<UserProfile, 'onboardingCompleted'>, plan?: CalculatedNutritionPlan) => {
      const today = getTodayKey();
      const prev = stateRef.current;
      const existingToday = prev.healthMetrics[today];
      const nextProfile: UserProfile = {
        ...profileData,
        onboardingCompleted: true,
        lastAiPlan: plan ?? prev.profile.lastAiPlan,
      };
      const nextGoals: NutritionGoals = plan
        ? {
            ...prev.goals,
            dailyCalories: plan.dailyCalories,
            proteinG: plan.proteinG,
            carbsG: plan.carbsG,
            fatG: plan.fatG,
          }
        : prev.goals;
      const nextWaterSettings: WaterReminderSettings = plan
        ? {
            ...prev.waterSettings,
            dailyGoalMl: plan.dailyWaterMl,
          }
        : prev.waterSettings;
      const nextTodayHealth: HealthDayMetrics = {
        date: today,
        activeCalories: existingToday?.activeCalories ?? 450,
        steps: existingToday?.steps ?? 8200,
        weightKg: profileData.weightKg,
        restingHeartRate: existingToday?.restingHeartRate ?? 60,
        sleepHours: existingToday?.sleepHours ?? 7.5,
        source: existingToday?.source ?? 'manual',
        lastSyncedAt: new Date().toISOString(),
      };

      setState((curr) => ({
        ...curr,
        profile: nextProfile,
        goals: nextGoals,
        waterSettings: nextWaterSettings,
        healthMetrics: {
          ...curr.healthMetrics,
          [today]: nextTodayHealth,
        },
      }));

      void syncUserAccountFields({
        profile: nextProfile,
        goals: nextGoals,
        waterSettings: nextWaterSettings,
      });
      void syncHealthDayDoc(nextTodayHealth);
    },
    [syncHealthDayDoc, syncUserAccountFields],
  );

  const skipOnboarding = useCallback(() => {
    const nextProfile: UserProfile = {
      ...stateRef.current.profile,
      onboardingCompleted: true,
    };
    setState((prev) => ({...prev, profile: nextProfile}));
    void syncUserAccountFields({profile: nextProfile});
  }, [syncUserAccountFields]);

  const reopenOnboarding = useCallback(() => {
    const nextProfile: UserProfile = {
      ...stateRef.current.profile,
      onboardingCompleted: false,
    };
    setState((prev) => ({...prev, profile: nextProfile}));
    void syncUserAccountFields({profile: nextProfile});
  }, [syncUserAccountFields]);

  const addFoodEntries = useCallback(
    (entries: Array<Omit<FoodEntry, 'id' | 'timestamp'>>) => {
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

      if (activeUid && cloudReadyRef.current) {
        void (async () => {
          const path = `users/${activeUid}/foodEntries`;
          try {
            const batch = writeBatch(db);
            for (const entry of withIds) {
              const docId = sanitizeDocId(entry.id, 'meal');
              batch.set(doc(db, 'users', activeUid, 'foodEntries', docId), {
                ...sanitizeFoodEntryPayload(activeUid, entry),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();
          } catch (err) {
            surfaceFirestoreError(err, OperationType.CREATE, path);
          }
        })();
      }
    },
    [activeUid, surfaceFirestoreError],
  );

  const updateFoodEntry = useCallback(
    (id: string, patch: Partial<Omit<FoodEntry, 'id'>>) => {
      const existing = stateRef.current.foodEntries.find((f) => f.id === id);
      const merged: FoodEntry | null = existing ? {...existing, ...patch} : null;

      setState((prev) => ({
        ...prev,
        foodEntries: prev.foodEntries.map((item) => (item.id === id ? {...item, ...patch} : item)),
      }));

      if (activeUid && cloudReadyRef.current && merged) {
        const docId = sanitizeDocId(id, 'meal');
        const path = `users/${activeUid}/foodEntries/${docId}`;
        const sanitized = sanitizeFoodEntryPayload(activeUid, merged);
        const updatePayload: Record<string, unknown> = {
          name: sanitized.name,
          servingLabel: sanitized.servingLabel,
          calories: sanitized.calories,
          protein: sanitized.protein,
          carbs: sanitized.carbs,
          fat: sanitized.fat,
          mealType: sanitized.mealType,
          date: sanitized.date,
          updatedAt: serverTimestamp(),
        };
        if ('fiber' in sanitized) {
          updatePayload.fiber = sanitized.fiber;
        }
        void (async () => {
          try {
            await updateDoc(doc(db, 'users', activeUid, 'foodEntries', docId), updatePayload);
          } catch (err) {
            surfaceFirestoreError(err, OperationType.UPDATE, path);
          }
        })();
      }
    },
    [activeUid, surfaceFirestoreError],
  );

  const deleteFoodEntry = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        foodEntries: prev.foodEntries.filter((item) => item.id !== id),
      }));

      if (activeUid && cloudReadyRef.current) {
        const docId = sanitizeDocId(id, 'meal');
        const path = `users/${activeUid}/foodEntries/${docId}`;
        void (async () => {
          try {
            await deleteDoc(doc(db, 'users', activeUid, 'foodEntries', docId));
          } catch (err) {
            surfaceFirestoreError(err, OperationType.DELETE, path);
          }
        })();
      }
    },
    [activeUid, surfaceFirestoreError],
  );

  const toggleFavorite = useCallback(
    (item: FoodCatalogItem) => {
      const prevFavs = stateRef.current.favorites;
      const match = prevFavs.find(
        (f) => f.id === item.id || f.name.toLowerCase() === item.name.toLowerCase(),
      );

      setState((prev) => ({
        ...prev,
        favorites: match
          ? prev.favorites.filter(
              (f) => f.id !== match.id && f.name.toLowerCase() !== item.name.toLowerCase(),
            )
          : [item, ...prev.favorites],
      }));

      if (activeUid && cloudReadyRef.current) {
        if (match) {
          const favId = sanitizeDocId(match.id, 'fav');
          const path = `users/${activeUid}/favorites/${favId}`;
          void (async () => {
            try {
              await deleteDoc(doc(db, 'users', activeUid, 'favorites', favId));
            } catch (err) {
              surfaceFirestoreError(err, OperationType.DELETE, path);
            }
          })();
        } else {
          const favId = sanitizeDocId(item.id, 'fav');
          const path = `users/${activeUid}/favorites/${favId}`;
          void (async () => {
            try {
              await setDoc(doc(db, 'users', activeUid, 'favorites', favId), {
                ...sanitizeFavoriteFoodPayload(activeUid, item),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } catch (err) {
              surfaceFirestoreError(err, OperationType.CREATE, path);
            }
          })();
        }
      }
    },
    [activeUid, surfaceFirestoreError],
  );

  const addWater = useCallback(
    (date: string, amountMl: number, label = 'Quick add') => {
      if (amountMl <= 0) return;
      const entry: WaterEntry = {
        id: makeId('water'),
        date,
        amountMl: Math.round(amountMl),
        label,
        timestamp: new Date().toISOString(),
      };
      const nextWs: WaterReminderSettings = {
        ...stateRef.current.waterSettings,
        lastNotifiedAt: Date.now(),
        snoozedUntil: null,
      };
      setState((prev) => ({
        ...prev,
        waterEntries: [entry, ...prev.waterEntries],
        waterSettings: nextWs,
      }));

      if (activeUid && cloudReadyRef.current) {
        const docId = sanitizeDocId(entry.id, 'water');
        const path = `users/${activeUid}/waterEntries/${docId}`;
        void (async () => {
          try {
            await setDoc(doc(db, 'users', activeUid, 'waterEntries', docId), {
              ...sanitizeWaterEntryPayload(activeUid, entry),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            surfaceFirestoreError(err, OperationType.CREATE, path);
          }
        })();
        void syncUserAccountFields({waterSettings: nextWs});
      }
    },
    [activeUid, surfaceFirestoreError, syncUserAccountFields],
  );

  const deleteWaterEntry = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        waterEntries: prev.waterEntries.filter((w) => w.id !== id),
      }));

      if (activeUid && cloudReadyRef.current) {
        const docId = sanitizeDocId(id, 'water');
        const path = `users/${activeUid}/waterEntries/${docId}`;
        void (async () => {
          try {
            await deleteDoc(doc(db, 'users', activeUid, 'waterEntries', docId));
          } catch (err) {
            surfaceFirestoreError(err, OperationType.DELETE, path);
          }
        })();
      }
    },
    [activeUid, surfaceFirestoreError],
  );

  const undoLastWaterForDate = useCallback(
    (date: string) => {
      const target = stateRef.current.waterEntries.find((w) => w.date === date);
      if (!target) return;
      deleteWaterEntry(target.id);
    },
    [deleteWaterEntry],
  );

  const updateWaterSettings = useCallback(
    (patch: Partial<WaterReminderSettings>) => {
      const nextWs: WaterReminderSettings = {...stateRef.current.waterSettings, ...patch};
      setState((prev) => ({
        ...prev,
        waterSettings: nextWs,
      }));

      if (activeUid && cloudReadyRef.current) {
        if (waterSettingsDebounceRef.current) {
          window.clearTimeout(waterSettingsDebounceRef.current);
        }
        waterSettingsDebounceRef.current = window.setTimeout(() => {
          void syncUserAccountFields({waterSettings: stateRef.current.waterSettings});
        }, 1000);
      }
    },
    [activeUid, syncUserAccountFields],
  );

  const snoozeWaterReminder = useCallback(
    (minutes = 15) => {
      const nextWs: WaterReminderSettings = {
        ...stateRef.current.waterSettings,
        snoozedUntil: Date.now() + minutes * 60 * 1000,
      };
      setState((prev) => ({...prev, waterSettings: nextWs}));
      void syncUserAccountFields({waterSettings: nextWs});
    },
    [syncUserAccountFields],
  );

  const markReminderNotified = useCallback(() => {
    const nextWs: WaterReminderSettings = {
      ...stateRef.current.waterSettings,
      lastNotifiedAt: Date.now(),
      snoozedUntil: null,
    };
    setState((prev) => ({...prev, waterSettings: nextWs}));
    void syncUserAccountFields({waterSettings: nextWs});
  }, [syncUserAccountFields]);

  const upsertHealthMetrics = useCallback(
    (date: string, patch: Partial<HealthDayMetrics>) => {
      const prev = stateRef.current;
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
      const updatedDay: HealthDayMetrics = {
        ...existing,
        ...patch,
        date,
        lastSyncedAt: new Date().toISOString(),
      };
      setState((curr) => ({
        ...curr,
        healthMetrics: {
          ...curr.healthMetrics,
          [date]: updatedDay,
        },
      }));
      void syncHealthDayDoc(updatedDay);
    },
    [syncHealthDayDoc],
  );

  const mergeHealthMetricsMap = useCallback(
    (days: Record<string, HealthDayMetrics>) => {
      setState((prev) => ({
        ...prev,
        healthMetrics: {
          ...prev.healthMetrics,
          ...days,
        },
      }));

      if (activeUid && cloudReadyRef.current) {
        const list = Object.values(days);
        const path = `users/${activeUid}/healthDays`;
        void (async () => {
          try {
            // Chunk batches under Firestore's 500-write limit
            for (let i = 0; i < list.length; i += 350) {
              const slice = list.slice(i, i + 350);
              const batch = writeBatch(db);
              for (const day of slice) {
                const dateKey = sanitizeDateKey(day.date);
                const ref = doc(db, 'users', activeUid, 'healthDays', dateKey);
                const sanitized = sanitizeHealthDayPayload(activeUid, day);
                if (cloudHealthDatesRef.current.has(dateKey)) {
                  const updatePayload: Record<string, unknown> = {
                    activeCalories: sanitized.activeCalories,
                    steps: sanitized.steps,
                    weightKg: sanitized.weightKg,
                    restingHeartRate: sanitized.restingHeartRate,
                    sleepHours: sanitized.sleepHours,
                    source: sanitized.source,
                    lastSyncedAt: sanitized.lastSyncedAt,
                    updatedAt: serverTimestamp(),
                  };
                  if ('waterSyncedMl' in sanitized) {
                    updatePayload.waterSyncedMl = sanitized.waterSyncedMl;
                  }
                  batch.update(ref, updatePayload);
                } else {
                  cloudHealthDatesRef.current.add(dateKey);
                  batch.set(ref, {
                    ...sanitized,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                  });
                }
              }
              await batch.commit();
            }
          } catch (err) {
            surfaceFirestoreError(err, OperationType.WRITE, path);
          }
        })();
      }
    },
    [activeUid, surfaceFirestoreError],
  );

  const updateGoals = useCallback(
    (patch: Partial<NutritionGoals>) => {
      setState((prev) => ({
        ...prev,
        goals: {...prev.goals, ...patch},
      }));

      if (activeUid && cloudReadyRef.current) {
        // Immediate save for boolean toggle; 1s debounce for numeric inputs
        if ('includeActiveCaloriesInBudget' in patch && Object.keys(patch).length === 1) {
          void syncUserAccountFields({
            goals: {...stateRef.current.goals, ...patch},
          });
        } else {
          if (goalsDebounceRef.current) {
            window.clearTimeout(goalsDebounceRef.current);
          }
          goalsDebounceRef.current = window.setTimeout(() => {
            void syncUserAccountFields({goals: stateRef.current.goals});
          }, 1000);
        }
      }
    },
    [activeUid, syncUserAccountFields],
  );

  const importBackupJSON = useCallback(
    (rawJson: string): {ok: boolean; message: string} => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<NourishState>;
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.foodEntries)) {
          return {ok: false, message: 'That file does not match the Nourish backup format.'};
        }
        const fallback = createInitialState();
        const nextState: NourishState = {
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
        };
        const prevFoodIds = new Set(stateRef.current.foodEntries.map((f) => f.id));
        const prevWaterIds = new Set(stateRef.current.waterEntries.map((w) => w.id));
        const prevFavIds = new Set(stateRef.current.favorites.map((f) => f.id));
        setState(nextState);

        if (activeUid && cloudReadyRef.current) {
          void syncUserAccountFields({
            profile: nextState.profile,
            goals: nextState.goals,
            waterSettings: nextState.waterSettings,
          });
          void mergeHealthMetricsMap(nextState.healthMetrics);
          void (async () => {
            const path = `users/${activeUid}/backupRestore`;
            try {
              const batch = writeBatch(db);
              for (const entry of nextState.foodEntries.slice(0, 150)) {
                const docId = sanitizeDocId(entry.id, 'meal');
                const ref = doc(db, 'users', activeUid, 'foodEntries', docId);
                const sanitized = sanitizeFoodEntryPayload(activeUid, entry);
                if (prevFoodIds.has(docId)) {
                  const upd: Record<string, unknown> = {
                    name: sanitized.name,
                    servingLabel: sanitized.servingLabel,
                    calories: sanitized.calories,
                    protein: sanitized.protein,
                    carbs: sanitized.carbs,
                    fat: sanitized.fat,
                    mealType: sanitized.mealType,
                    date: sanitized.date,
                    updatedAt: serverTimestamp(),
                  };
                  if ('fiber' in sanitized) upd.fiber = sanitized.fiber;
                  batch.update(ref, upd);
                } else {
                  batch.set(ref, {
                    ...sanitized,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                  });
                }
              }
              for (const entry of nextState.waterEntries.slice(0, 150)) {
                const docId = sanitizeDocId(entry.id, 'water');
                const ref = doc(db, 'users', activeUid, 'waterEntries', docId);
                const sanitized = sanitizeWaterEntryPayload(activeUid, entry);
                if (prevWaterIds.has(docId)) {
                  batch.update(ref, {
                    amountMl: sanitized.amountMl,
                    label: sanitized.label,
                    date: sanitized.date,
                    updatedAt: serverTimestamp(),
                  });
                } else {
                  batch.set(ref, {
                    ...sanitized,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                  });
                }
              }
              for (const fav of nextState.favorites.slice(0, 50)) {
                const favId = sanitizeDocId(fav.id, 'fav');
                const ref = doc(db, 'users', activeUid, 'favorites', favId);
                const sanitized = sanitizeFavoriteFoodPayload(activeUid, fav);
                if (prevFavIds.has(favId)) {
                  const upd: Record<string, unknown> = {
                    name: sanitized.name,
                    servingLabel: sanitized.servingLabel,
                    calories: sanitized.calories,
                    protein: sanitized.protein,
                    carbs: sanitized.carbs,
                    fat: sanitized.fat,
                    category: sanitized.category,
                    updatedAt: serverTimestamp(),
                  };
                  if ('fiber' in sanitized) upd.fiber = sanitized.fiber;
                  batch.update(ref, upd);
                } else {
                  batch.set(ref, {
                    ...sanitized,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                  });
                }
              }
              await batch.commit();
            } catch (err) {
              surfaceFirestoreError(err, OperationType.WRITE, path);
            }
          })();
          return {ok: true, message: 'Backup restored and synced to your Firebase cloud account.'};
        }

        return {ok: true, message: 'Backup restored to this device.'};
      } catch {
        return {ok: false, message: 'Could not read JSON backup file.'};
      }
    },
    [activeUid, mergeHealthMetricsMap, surfaceFirestoreError, syncUserAccountFields],
  );

  const resetAllData = useCallback(() => {
    const fresh = createInitialState();
    setState(fresh);

    if (activeUid && cloudReadyRef.current) {
      void (async () => {
        const subcollections = ['foodEntries', 'waterEntries', 'healthDays', 'favorites'] as const;
        try {
          for (const sub of subcollections) {
            const q = query(
              collection(db, 'users', activeUid, sub),
              where('userId', '==', activeUid),
              limit(250),
            );
            const snap = await getDocs(q);
            if (!snap.empty) {
              const batch = writeBatch(db);
              for (const d of snap.docs) {
                batch.delete(d.ref);
              }
              await batch.commit();
            }
          }
          cloudHealthDatesRef.current = new Set();
          await syncUserAccountFields({
            profile: fresh.profile,
            goals: fresh.goals,
            waterSettings: fresh.waterSettings,
          });
        } catch (err) {
          surfaceFirestoreError(err, OperationType.DELETE, `users/${activeUid}`);
        }
      })();
    }
  }, [activeUid, surfaceFirestoreError, syncUserAccountFields]);

  return {
    state,
    cloudSyncStatus,
    fatalFirestoreError,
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
