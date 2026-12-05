import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Activity,
  Droplets,
  LayoutGrid,
  Plus,
  Settings,
  Utensils,
} from 'lucide-react';
import {DateScroller} from './components/DateScroller';
import {FoodDiaryView} from './components/FoodDiaryView';
import {HealthView} from './components/HealthView';
import {HydrationView} from './components/HydrationView';
import {LogMealSheet} from './components/LogMealSheet';
import {OfflineIndicator} from './components/PWAInstallButton';
import {SettingsView} from './components/SettingsView';
import {SummaryView} from './components/SummaryView';
import {WaterReminderBanner} from './components/WaterReminderBanner';
import {WebInstallGate} from './components/WebInstallGate';
import {WelcomeOnboarding} from './components/WelcomeOnboarding';
import {useFirebaseAuth} from './contexts/FirebaseContext';
import {useNourishStore} from './hooks/useNourishStore';
import {usePWAInstall} from './hooks/usePWA';
import {useTheme} from './hooks/useTheme';
import type {AppTab, MealType} from './types/nutrition';
import {formatHourLabel, formatWaterAmount, getTodayKey} from './utils/date';

const DESKTOP_PREVIEW_STORAGE_KEY = 'nourish_desktop_preview_v1';

const NAV_ITEMS: Array<{
  key: AppTab;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}> = [
  {key: 'summary', label: 'Summary', icon: LayoutGrid},
  {key: 'diary', label: 'Diary', icon: Utensils},
  {key: 'hydration', label: 'Hydration', icon: Droplets},
  {key: 'health', label: 'Health', icon: Activity},
  {key: 'settings', label: 'Settings', icon: Settings},
];

function getDefaultMealSlot(): MealType {
  const hour = new Date().getHours();
  if (hour < 11) return 'breakfast';
  if (hour < 15) return 'lunch';
  if (hour < 21) return 'dinner';
  return 'snacks';
}

export default function App() {
  const {theme, setTheme, toggleTheme} = useTheme();
  const pwa = usePWAInstall();
  const [desktopPreviewEnabled, setDesktopPreviewEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(DESKTOP_PREVIEW_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const canAccessApp = pwa.isStandalone || (pwa.isDesktop && desktopPreviewEnabled);

  const handleEnterDesktopPreview = useCallback(() => {
    if (!pwa.isDesktop) return;
    setDesktopPreviewEnabled(true);
    try {
      window.sessionStorage.setItem(DESKTOP_PREVIEW_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }, [pwa.isDesktop]);

  const handleExitDesktopPreview = useCallback(() => {
    setDesktopPreviewEnabled(false);
    try {
      window.sessionStorage.removeItem(DESKTOP_PREVIEW_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const {user, authBusy, authError, signInWithGoogle} = useFirebaseAuth();
  const {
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
  } = useNourishStore();

  if (fatalFirestoreError) {
    throw fatalFirestoreError;
  }

  const [activeTab, setActiveTab] = useState<AppTab>('summary');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [logSheetOpen, setLogSheetOpen] = useState(false);
  const [logMealType, setLogMealType] = useState<MealType>(() => getDefaultMealSlot());
  const [reminderBannerOpen, setReminderBannerOpen] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return window.Notification.permission;
  });

  const dayFoodEntries = useMemo(
    () => state.foodEntries.filter((entry) => entry.date === selectedDate),
    [state.foodEntries, selectedDate],
  );

  const dayWaterEntries = useMemo(
    () => state.waterEntries.filter((entry) => entry.date === selectedDate),
    [state.waterEntries, selectedDate],
  );

  const todayKey = getTodayKey();
  const todayWaterTotalMl = useMemo(
    () =>
      state.waterEntries
        .filter((entry) => entry.date === todayKey)
        .reduce((sum, item) => sum + item.amountMl, 0),
    [state.waterEntries, todayKey],
  );
  const todayWaterRemainingMl = Math.max(0, state.waterSettings.dailyGoalMl - todayWaterTotalMl);

  const dayHealth = state.healthMetrics[selectedDate];

  const loggedDates = useMemo(() => {
    const set = new Set<string>();
    for (const f of state.foodEntries) set.add(f.date);
    for (const w of state.waterEntries) set.add(w.date);
    return set;
  }, [state.foodEntries, state.waterEntries]);

  const fireWaterNotification = useCallback(() => {
    setReminderBannerOpen(true);
    markReminderNotified();
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'granted'
    ) {
      try {
        new window.Notification('Nourish · Time to hydrate', {
          body:
            todayWaterRemainingMl > 0
              ? `${formatWaterAmount(todayWaterRemainingMl, state.waterSettings.unit)} remaining toward your daily water goal.`
              : 'Stay refreshed with a quick glass of water.',
          icon: '/pwa-192x192.png',
        });
      } catch {
        // Ignore OS notification errors when running inside restricted frames
      }
    }
  }, [markReminderNotified, state.waterSettings.unit, todayWaterRemainingMl]);

  useEffect(() => {
    if (!canAccessApp || !state.profile.onboardingCompleted) return;
    const interval = window.setInterval(() => {
      const now = Date.now();
      setNowTick(now);

      const ws = state.waterSettings;
      if (!ws.enabled) return;

      const currentHour = new Date(now).getHours();
      if (currentHour < ws.startHour || currentHour >= ws.endHour) return;

      if (ws.snoozedUntil) {
        if (now >= ws.snoozedUntil) {
          fireWaterNotification();
        }
        return;
      }

      const lastAt = ws.lastNotifiedAt ?? now;
      const dueAt = lastAt + ws.intervalMinutes * 60 * 1000;
      if (now >= dueAt) {
        fireWaterNotification();
      }
    }, 15000);

    return () => window.clearInterval(interval);
  }, [canAccessApp, fireWaterNotification, state.profile.onboardingCompleted, state.waterSettings]);

  const nextReminderText = useMemo(() => {
    const ws = state.waterSettings;
    if (!ws.enabled) return 'Reminders paused';

    const currentHour = new Date(nowTick).getHours();
    if (currentHour < ws.startHour || currentHour >= ws.endHour) {
      return `Quiet hours · Resumes ${formatHourLabel(ws.startHour)}`;
    }

    if (ws.snoozedUntil && ws.snoozedUntil > nowTick) {
      const minsLeft = Math.max(1, Math.ceil((ws.snoozedUntil - nowTick) / 60000));
      return `Snoozed · Next reminder in ${minsLeft} min`;
    }

    const lastAt = ws.lastNotifiedAt ?? nowTick;
    const dueAt = lastAt + ws.intervalMinutes * 60 * 1000;
    const minsLeft = Math.max(1, Math.ceil((dueAt - nowTick) / 60000));
    return `Next reminder in ${minsLeft} min`;
  }, [nowTick, state.waterSettings]);

  const handleRequestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return;
    }
    try {
      const permission = await window.Notification.requestPermission();
      setNotificationPermission(permission);
    } catch {
      setNotificationPermission('denied');
    }
  };

  const handleOpenLogSheet = (mealType?: MealType) => {
    setLogMealType(mealType ?? getDefaultMealSlot());
    setLogSheetOpen(true);
  };

  if (!canAccessApp) {
    return (
      <>
        <WebInstallGate
          isIOS={pwa.isIOS}
          isIOSInAppBrowser={pwa.isIOSInAppBrowser}
          isIOSThirdPartyBrowser={pwa.isIOSThirdPartyBrowser}
          isAndroid={pwa.isAndroid}
          isAndroidInAppBrowser={pwa.isAndroidInAppBrowser}
          isDesktop={pwa.isDesktop}
          isInstallable={pwa.isInstallable}
          justInstalled={pwa.justInstalled}
          theme={theme}
          onToggleTheme={toggleTheme}
          onPromptInstall={pwa.promptInstall}
          onEnterDesktopPreview={handleEnterDesktopPreview}
        />
        <OfflineIndicator />
      </>
    );
  }

  const showDesktopPreviewBar = pwa.isDesktop && !pwa.isStandalone && desktopPreviewEnabled;

  if (!state.profile.onboardingCompleted) {
    return (
      <div className="min-h-dvh bg-[#F2F2F7] dark:bg-[#000000] transition-colors">
        {showDesktopPreviewBar && (
          <div className="bg-white/95 dark:bg-[#1C1C1E]/95 border-b border-slate-900/[0.06] dark:border-white/[0.08]">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3 text-xs">
              <span className="text-[#4B5563] dark:text-[#9CA3AF]">
                Desktop Preview · Mobile visitors must install Nourish to their Home Screen
              </span>
              <button
                type="button"
                onClick={handleExitDesktopPreview}
                className="font-semibold text-[#E11D48] dark:text-[#FF375F] hover:underline whitespace-nowrap cursor-pointer"
              >
                View Install Guide
              </button>
            </div>
          </div>
        )}
        <WelcomeOnboarding
          initialProfile={state.profile}
          signedInEmail={user?.email ?? null}
          authBusy={authBusy}
          authError={authError}
          onSignInWithGoogle={() => {
            void signInWithGoogle();
          }}
          onComplete={(profileData, plan) => {
            applyOnboardingPlan(profileData, plan);
            setActiveTab('summary');
          }}
          onSkip={() => {
            skipOnboarding();
            setActiveTab('summary');
          }}
        />
        <OfflineIndicator />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#F2F2F7] dark:bg-[#000000] text-[#111827] dark:text-[#F9FAFB] flex flex-col transition-colors">
      {showDesktopPreviewBar && (
        <div className="bg-white/95 dark:bg-[#1C1C1E]/95 border-b border-slate-900/[0.06] dark:border-white/[0.08]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-3 text-xs">
            <span className="text-[#4B5563] dark:text-[#9CA3AF]">
              Desktop Preview · Mobile browsers on iOS &amp; Android open the Home Screen install
              guide
            </span>
            <button
              type="button"
              onClick={handleExitDesktopPreview}
              className="font-semibold text-[#E11D48] dark:text-[#FF375F] hover:underline whitespace-nowrap cursor-pointer"
            >
              View Install Guide
            </button>
          </div>
        </div>
      )}

      {/* Desktop 3-Zone Top Bar + Compact Mobile Sticky Header */}
      <header className="sticky top-0 z-30 bg-[#F2F2F7]/90 dark:bg-[#000000]/90 backdrop-blur-md border-b border-slate-900/[0.06] dark:border-white/[0.08] pt-safe">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-13 md:h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('summary')}
            className="font-display text-lg md:text-xl font-extrabold tracking-tight text-[#111827] dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Nourish
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[44px] px-1 relative transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#111827] dark:text-white font-semibold'
                      : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[1px] h-0.5 rounded-full bg-[#E11D48] dark:bg-[#FF375F]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleOpenLogSheet()}
              className="min-h-[40px] md:min-h-[44px] px-3.5 md:px-4 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs md:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Log Meal</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 md:pb-12 space-y-5">
        {activeTab === 'settings' ? (
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827] dark:text-[#F9FAFB]">
              Settings
            </h1>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
              Apple Health sync, Light &amp; Dark appearance, AI calorie plan, and device storage
            </p>
          </div>
        ) : (
          <DateScroller
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            loggedDates={loggedDates}
          />
        )}

        {activeTab === 'summary' && (
          <SummaryView
            selectedDate={selectedDate}
            dayFoodEntries={dayFoodEntries}
            dayWaterEntries={dayWaterEntries}
            waterSettings={state.waterSettings}
            dayHealth={dayHealth}
            goals={state.goals}
            nextReminderText={nextReminderText}
            onOpenLogSheet={handleOpenLogSheet}
            onAddWater={(ml, label) => addWater(selectedDate, ml, label)}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'diary' && (
          <FoodDiaryView
            dayFoodEntries={dayFoodEntries}
            goals={state.goals}
            onOpenLogSheet={handleOpenLogSheet}
            onUpdateFood={updateFoodEntry}
            onDeleteFood={deleteFoodEntry}
          />
        )}

        {activeTab === 'hydration' && (
          <HydrationView
            dayWaterEntries={dayWaterEntries}
            settings={state.waterSettings}
            nextReminderText={nextReminderText}
            notificationPermission={notificationPermission}
            onAddWater={(ml, label) => addWater(selectedDate, ml, label)}
            onDeleteWater={deleteWaterEntry}
            onUndoLastWater={() => undoLastWaterForDate(selectedDate)}
            onUpdateSettings={updateWaterSettings}
            onRequestNotificationPermission={handleRequestNotificationPermission}
            onTriggerTestReminder={fireWaterNotification}
          />
        )}

        {activeTab === 'health' && (
          <HealthView
            selectedDate={selectedDate}
            dayHealth={dayHealth}
            healthMetricsMap={state.healthMetrics}
            includeActiveCaloriesInBudget={state.goals.includeActiveCaloriesInBudget}
            onUpsertHealth={upsertHealthMetrics}
            onOpenSettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            selectedDate={selectedDate}
            state={state}
            profile={state.profile}
            dayHealth={dayHealth}
            healthMetricsMap={state.healthMetrics}
            goals={state.goals}
            foodEntries={state.foodEntries}
            waterEntries={state.waterEntries}
            cloudSyncStatus={cloudSyncStatus}
            theme={theme}
            onSetTheme={setTheme}
            onMergeHealthMap={mergeHealthMetricsMap}
            onUpdateGoals={updateGoals}
            onReopenOnboarding={reopenOnboarding}
            onImportBackup={importBackupJSON}
            onResetData={resetAllData}
          />
        )}
      </main>

      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/92 dark:bg-[#1C1C1E]/92 backdrop-blur-md border-t border-slate-900/[0.08] dark:border-white/[0.1] pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#E11D48] dark:text-[#FF375F]'
                    : 'text-[#6B7280] dark:text-[#9CA3AF]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-semibold tracking-tight leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <LogMealSheet
        open={logSheetOpen}
        selectedDate={selectedDate}
        initialMealType={logMealType}
        favorites={state.favorites}
        onClose={() => setLogSheetOpen(false)}
        onAddEntries={addFoodEntries}
        onToggleFavorite={toggleFavorite}
      />

      <WaterReminderBanner
        visible={reminderBannerOpen}
        remainingMl={todayWaterRemainingMl}
        unit={state.waterSettings.unit}
        onLogQuickWater={() => {
          addWater(todayKey, 250, 'Reminder sip');
          setReminderBannerOpen(false);
        }}
        onSnooze={() => {
          snoozeWaterReminder(15);
          setReminderBannerOpen(false);
        }}
        onDismiss={() => setReminderBannerOpen(false)}
      />

      <OfflineIndicator />
    </div>
  );
}
