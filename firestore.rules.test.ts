/**
 * Firestore Security Rules Verification Suite — Dirty Dozen Payloads
 *
 * Verifies that all 12 adversarial attack vectors defined in security_spec.md
 * return PERMISSION_DENIED against firestore.rules when executed under the
 * Firebase Emulator (@firebase/rules-unit-testing).
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: {uid: string; emailVerified: boolean} | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Identity spoofing on food entry create',
    operation: 'create',
    path: 'users/alice/foodEntries/meal_1',
    auth: {uid: 'alice', emailVerified: true},
    payload: {
      userId: 'bob',
      date: '2026-12-05',
      mealType: 'lunch',
      name: 'Chicken Salad',
      servingLabel: '1 bowl',
      calories: 420,
      protein: 38,
      carbs: 22,
      fat: 18,
      source: 'manual',
      timestamp: '2026-12-05T12:00:00.000Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-tenant read of another user root document',
    operation: 'get',
    path: 'users/alice',
    auth: {uid: 'bob', emailVerified: true},
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified email user write attempt',
    operation: 'create',
    path: 'users/alice',
    auth: {uid: 'alice', emailVerified: false},
    payload: {userId: 'alice'},
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow field injection on food entry create',
    operation: 'create',
    path: 'users/alice/foodEntries/meal_2',
    auth: {uid: 'alice', emailVerified: true},
    payload: {
      userId: 'alice',
      date: '2026-12-05',
      mealType: 'dinner',
      name: 'Salmon Bowl',
      servingLabel: '1 bowl',
      calories: 560,
      protein: 42,
      carbs: 48,
      fat: 20,
      source: 'search',
      timestamp: '2026-12-05T18:30:00.000Z',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field injection on user account update',
    operation: 'update',
    path: 'users/alice',
    auth: {uid: 'alice', emailVerified: true},
    payload: {role: 'superadmin'},
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Immutable createdAt / userId tampering on update',
    operation: 'update',
    path: 'users/alice/foodEntries/meal_1',
    auth: {uid: 'alice', emailVerified: true},
    payload: {userId: 'charlie', createdAt: '2020-01-01T00:00:00.000Z'},
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client-forged timestamp on water entry create',
    operation: 'create',
    path: 'users/alice/waterEntries/water_1',
    auth: {uid: 'alice', emailVerified: true},
    payload: {
      userId: 'alice',
      date: '2026-12-05',
      amountMl: 350,
      label: 'Glass',
      timestamp: '2026-12-05T09:00:00.000Z',
      createdAt: '2020-01-01T00:00:00.000Z',
      updatedAt: '2020-01-01T00:00:00.000Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Resource poisoning via oversized invalid document ID',
    operation: 'create',
    path: `users/alice/foodEntries/${'x'.repeat(160)}`,
    auth: {uid: 'alice', emailVerified: true},
    payload: {userId: 'alice'},
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Value poisoning via oversized name and string calories',
    operation: 'update',
    path: 'users/alice/foodEntries/meal_1',
    auth: {uid: 'alice', emailVerified: true},
    payload: {name: 'A'.repeat(300), calories: '999'},
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Orphaned subcollection write without parent user document',
    operation: 'create',
    path: 'users/orphanUser/foodEntries/meal_3',
    auth: {uid: 'orphanUser', emailVerified: true},
    payload: {
      userId: 'orphanUser',
      date: '2026-12-05',
      mealType: 'snacks',
      name: 'Almonds',
      servingLabel: '1 oz',
      calories: 164,
      protein: 6,
      carbs: 6,
      fat: 14,
      source: 'search',
      timestamp: '2026-12-05T15:00:00.000Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Unbounded tips array injection on user profile update',
    operation: 'update',
    path: 'users/alice',
    auth: {uid: 'alice', emailVerified: true},
    payload: {
      profile: {
        lastAiPlan: {
          tips: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
        },
      },
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Health day document ID mismatch with date payload field',
    operation: 'create',
    path: 'users/alice/healthDays/2026-12-05',
    auth: {uid: 'alice', emailVerified: true},
    payload: {
      userId: 'alice',
      date: '2026-12-01',
      activeCalories: 480,
      steps: 9000,
      weightKg: 71,
      restingHeartRate: 58,
      sleepHours: 7.5,
      source: 'manual',
      lastSyncedAt: '2026-12-05T08:00:00.000Z',
    },
    expected: 'PERMISSION_DENIED',
  },
];
