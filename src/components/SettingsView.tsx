import React, {useRef, useState} from 'react';
import {
  Activity,
  Cloud,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Github,
  Loader2,
  LogOut,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Upload,
  User,
} from 'lucide-react';
import {useFirebaseAuth} from '../contexts/FirebaseContext';
import type {CloudSyncStatus} from '../hooks/useNourishStore';
import type {ThemeMode} from '../hooks/useTheme';
import type {
  FitnessGoal,
  FoodEntry,
  HealthDayMetrics,
  NourishState,
  NutritionGoals,
  UserProfile,
  WaterEntry,
} from '../types/nutrition';
import {
  buildDiaryCSV,
  downloadTextFile,
  generateSampleAppleHealthMetrics,
  parseAppleHealthCSV,
  parseAppleHealthXML,
  serializeBackup,
} from '../utils/appleHealthParser';
import {PWAInstallButton} from './PWAInstallButton';

interface SettingsViewProps {
  selectedDate: string;
  state: NourishState;
  profile: UserProfile;
  dayHealth: HealthDayMetrics | undefined;
  healthMetricsMap: Record<string, HealthDayMetrics>;
  goals: NutritionGoals;
  foodEntries: FoodEntry[];
  waterEntries: WaterEntry[];
  cloudSyncStatus: CloudSyncStatus;
  theme: ThemeMode;
  onSetTheme: (mode: ThemeMode) => void;
  onMergeHealthMap: (days: Record<string, HealthDayMetrics>) => void;
  onUpdateGoals: (patch: Partial<NutritionGoals>) => void;
  onReopenOnboarding: () => void;
  onImportBackup: (rawJson: string) => {ok: boolean; message: string};
  onResetData: () => void;
}

const GOAL_LABELS: Record<FitnessGoal, string> = {
  lose_weight: 'Lose Weight',
  maintain_weight: 'Maintain Weight',
  gain_muscle: 'Gain Muscle',
  gain_weight: 'Gain Weight',
  recomposition: 'Body Recomposition',
};

export const SettingsView: React.FC<SettingsViewProps> = ({
  selectedDate,
  state,
  profile,
  dayHealth,
  healthMetricsMap,
  goals,
  foodEntries,
  waterEntries,
  cloudSyncStatus,
  theme,
  onSetTheme,
  onMergeHealthMap,
  onUpdateGoals,
  onReopenOnboarding,
  onImportBackup,
  onResetData,
}) => {
  const {user, authReady, authBusy, authError, signInWithGoogle, signOutUser} = useFirebaseAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const [importFeedback, setImportFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleHealthFile = async (file: File) => {
    setImportFeedback(null);
    try {
      const text = await file.text();
      const lowerName = file.name.toLowerCase();
      const isXml = lowerName.endsWith('.xml') || text.trimStart().startsWith('<');
      const result = isXml ? parseAppleHealthXML(text) : parseAppleHealthCSV(text);

      if (result.importedDayCount === 0) {
        setImportFeedback({type: 'error', text: result.summary});
        return;
      }

      onMergeHealthMap(result.days);
      setImportFeedback({type: 'success', text: result.summary});
    } catch {
      setImportFeedback({
        type: 'error',
        text: 'Could not read that file. Please select an Apple Health export.xml or .csv file.',
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleHealthFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleHealthFile(file);
    }
  };

  const handleLoadSample = () => {
    const sample = generateSampleAppleHealthMetrics(selectedDate);
    onMergeHealthMap(sample);
    setImportFeedback({
      type: 'success',
      text: 'Loaded 7 days of sample Apple Health metrics ending on the selected date.',
    });
  };

  const handleBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = await file.text();
    const res = onImportBackup(raw);
    setBackupFeedback({type: res.ok ? 'success' : 'error', text: res.message});
    e.target.value = '';
  };

  const computedMacroCalories = goals.proteinG * 4 + goals.carbsG * 4 + goals.fatG * 9;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Apple Health Sync + Profile & AI Plan */}
        <div className="lg:col-span-7 space-y-5">
          {/* Apple Health Sync */}
          <section
            aria-label="Apple Health Data Sync"
            className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-5 sm:p-7"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#E11D48] dark:text-[#FF375F]">
                  <Activity className="w-4 h-4" />
                  <span>Apple Health Integration</span>
                </div>
                <h2 className="text-xl font-bold text-[#111827] dark:text-white mt-0.5">
                  Sync Apple Health Data
                </h2>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                  Import your iPhone Health <code className="font-mono">export.xml</code> or CSV
                  directly on-device.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-slate-200/80 dark:hover:bg-[#3A3A3C] text-xs font-semibold text-[#111827] dark:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  Load Sample
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      `nourish-diary-${selectedDate}.csv`,
                      buildDiaryCSV(foodEntries, waterEntries, healthMetricsMap),
                      'text/csv;charset=utf-8',
                    )
                  }
                  className="min-h-[42px] px-3.5 rounded-xl border border-slate-900/10 dark:border-white/15 bg-white dark:bg-[#2C2C2E] hover:bg-slate-50 dark:hover:bg-[#3A3A3C] text-xs font-semibold text-[#111827] dark:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF]" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`mt-5 rounded-2xl border border-dashed p-5 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                isDragging
                  ? 'border-[#E11D48] bg-rose-50/60 dark:bg-rose-500/10'
                  : 'border-slate-300 dark:border-white/15 bg-[#F2F2F7]/70 dark:bg-[#2C2C2E]/60'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1C1C1E] border border-slate-900/[0.06] dark:border-white/10 flex items-center justify-center text-[#E11D48] dark:text-[#FF375F] shrink-0">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#111827] dark:text-white">
                    Drop Apple Health export.xml or CSV here
                  </p>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                    iPhone Health app → Profile → Export All Health Data →{' '}
                    <span className="font-mono">export.xml</span>
                  </p>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".xml,.csv,text/xml,application/xml,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] px-4 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Choose File
              </button>
            </div>

            {importFeedback && (
              <p
                role="status"
                className={`mt-3 text-xs font-medium ${
                  importFeedback.type === 'success'
                    ? 'text-[#059669] dark:text-emerald-400'
                    : 'text-[#DC2626] dark:text-rose-400'
                }`}
              >
                {importFeedback.text}
              </p>
            )}

            <div className="mt-5 pt-5 border-t border-slate-100 dark:border-white/[0.08] flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#111827] dark:text-white">
                  Add Active Energy to Daily Calorie Budget
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                  Adds synced Apple Health active burn to remaining daily calories (
                  {dayHealth ? `+${dayHealth.activeCalories} kcal today` : '0 kcal today'}).
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={goals.includeActiveCaloriesInBudget}
                aria-label="Add Active Energy to Daily Calorie Budget"
                onClick={() =>
                  onUpdateGoals({
                    includeActiveCaloriesInBudget: !goals.includeActiveCaloriesInBudget,
                  })
                }
                className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  goals.includeActiveCaloriesInBudget
                    ? 'bg-[#E11D48]'
                    : 'bg-slate-200 dark:bg-[#3A3A3C]'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${
                    goals.includeActiveCaloriesInBudget ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Profile & Daily Nutrition Goals */}
          <section
            aria-label="Profile and Daily Nutrition Goals"
            className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-5 sm:p-7 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                  <User className="w-4 h-4" />
                  <span>Body Profile &amp; AI Targets</span>
                </div>
                <h2 className="text-lg font-bold text-[#111827] dark:text-white mt-0.5">
                  {profile.name ? `${profile.name}'s Plan` : 'Personalized Nutrition Targets'}
                </h2>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 tabular-nums">
                  {profile.age > 0 && profile.heightCm > 0 && profile.weightKg > 0
                    ? `${profile.age} yrs · ${profile.heightCm} cm · ${profile.weightKg} kg · `
                    : 'No body stats entered yet · '}
                  Goal: {GOAL_LABELS[profile.goal]}
                </p>
              </div>

              <button
                type="button"
                onClick={onReopenOnboarding}
                className="min-h-[44px] px-4 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Recalculate with AI</span>
              </button>
            </div>

            {profile.lastAiPlan && (
              <div className="rounded-2xl bg-[#F2F2F7]/80 dark:bg-[#2C2C2E] p-4 space-y-1.5">
                <p className="text-xs font-semibold text-[#111827] dark:text-white tabular-nums">
                  AI Plan · {profile.lastAiPlan.weeklyPaceLabel} · TDEE{' '}
                  {profile.lastAiPlan.estimatedTdee.toLocaleString()} kcal
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  {profile.lastAiPlan.rationale}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(
                [
                  ['dailyCalories', 'Calories (kcal)', goals.dailyCalories, 50],
                  ['proteinG', 'Protein (g)', goals.proteinG, 5],
                  ['carbsG', 'Carbs (g)', goals.carbsG, 5],
                  ['fatG', 'Fat (g)', goals.fatG, 5],
                ] as const
              ).map(([field, label, val, step]) => (
                <label key={field} className="block">
                  <span className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                    {label}
                  </span>
                  <input
                    type="number"
                    min="0"
                    step={step}
                    value={val}
                    onChange={(e) => {
                      const next = Math.max(0, Math.round(Number(e.target.value) || 0));
                      onUpdateGoals({[field]: next});
                    }}
                    className="mt-1.5 w-full min-h-[44px] px-3 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-base font-bold tabular-nums text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30"
                  />
                </label>
              ))}
            </div>

            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
              Current macro split equals {computedMacroCalories.toLocaleString()} kcal (4 kcal/g P
              &amp; C · 9 kcal/g F).
            </p>
          </section>
        </div>

        {/* Right Column: Cloud Sync Account + Appearance Theme Switcher + iOS Install & Local Data */}
        <div className="lg:col-span-5 space-y-5">
          {/* Cloud Sync & Google Account */}
          <section
            aria-label="Cloud Sync Account"
            className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-5 sm:p-6 space-y-4"
          >
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#0284C7] dark:text-[#38BDF8]">
                <Cloud className="w-4 h-4" />
                <span>Firebase Cloud Sync</span>
              </div>
              <h2 className="text-base font-bold text-[#111827] dark:text-white mt-0.5">
                {user ? 'Synced Account' : 'Sync Across Devices'}
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                {user
                  ? cloudSyncStatus === 'syncing'
                    ? 'Syncing your nutrition, hydration, and Apple Health logs...'
                    : 'Your meals, water logs, goals, and Apple Health imports are backed up privately in real time.'
                  : 'Sign in with Google to back up and sync your daily nutrition, hydration, and Apple Health metrics across devices.'}
              </p>
            </div>

            {!authReady ? (
              <div className="min-h-[44px] flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Checking account...</span>
              </div>
            ) : user ? (
              <div className="space-y-3">
                <div className="rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] p-3.5 flex items-center gap-3">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Account avatar'}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#E11D48]/15 text-[#E11D48] dark:text-[#FF375F] flex items-center justify-center font-bold text-sm shrink-0">
                      {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#111827] dark:text-white truncate">
                      {user.displayName || 'Nourish Member'}
                    </p>
                    <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] truncate">
                      {user.email}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void signOutUser()}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-slate-200/80 dark:hover:bg-[#3A3A3C] text-xs font-semibold text-[#111827] dark:text-white inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{authBusy ? 'Signing out...' : 'Sign Out'}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void signInWithGoogle()}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#111827] dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-[#111827] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {authBusy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <Cloud className="w-4 h-4" />
                    <span>Sign in with Google</span>
                  </>
                )}
              </button>
            )}

            {authError && (
              <p role="alert" className="text-xs font-medium text-[#DC2626] dark:text-rose-400">
                {authError}
              </p>
            )}
          </section>

          {/* Appearance Switcher */}
          <section
            aria-label="Appearance Theme"
            className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-5 sm:p-6 space-y-4"
          >
            <div>
              <h2 className="text-base font-bold text-[#111827] dark:text-white">Appearance</h2>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                Switch between crisp iOS Light and high-contrast OLED Dark mode.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onSetTheme('light')}
                aria-pressed={theme === 'light'}
                className={`min-h-[76px] p-4 rounded-2xl border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                  theme === 'light'
                    ? 'bg-[#F2F2F7] border-[#E11D48] text-[#111827]'
                    : 'bg-[#F2F2F7]/60 dark:bg-[#2C2C2E] border-transparent text-[#6B7280] dark:text-[#9CA3AF] hover:bg-slate-200/70 dark:hover:bg-[#3A3A3C]'
                }`}
              >
                <Sun
                  className={`w-5 h-5 ${theme === 'light' ? 'text-[#E11D48]' : 'text-current'}`}
                />
                <span className="text-sm font-bold mt-2">iOS Light</span>
              </button>

              <button
                type="button"
                onClick={() => onSetTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`min-h-[76px] p-4 rounded-2xl border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                  theme === 'dark'
                    ? 'bg-[#000000] border-[#FF375F] text-white'
                    : 'bg-[#F2F2F7]/60 dark:bg-[#2C2C2E] border-transparent text-[#6B7280] dark:text-[#9CA3AF] hover:bg-slate-200/70 dark:hover:bg-[#3A3A3C]'
                }`}
              >
                <Moon
                  className={`w-5 h-5 ${theme === 'dark' ? 'text-[#FF375F]' : 'text-current'}`}
                />
                <span className="text-sm font-bold mt-2">OLED Dark</span>
              </button>
            </div>
          </section>

          {/* Home Screen Install & Local Storage Backup */}
          <section
            aria-label="iPhone App and Local Storage"
            className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-5 sm:p-6 space-y-4"
          >
            <div>
              <h2 className="text-base font-bold text-[#111827] dark:text-white">
                iPhone Home Screen &amp; Storage
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                {user
                  ? 'Logs stay cached on this device for offline access and sync privately to Firebase.'
                  : 'Logs are saved locally on this device, or sign in above to sync across devices.'}
              </p>
            </div>

            <div className="space-y-2.5">
              <PWAInstallButton variant="full" />

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      `nourish-backup-${selectedDate}.json`,
                      serializeBackup(state),
                      'application/json',
                    )
                  }
                  className="min-h-[44px] px-3 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-slate-200/80 dark:hover:bg-[#3A3A3C] text-xs font-semibold text-[#111827] dark:text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Backup JSON</span>
                </button>

                <input
                  ref={backupInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleBackupFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => backupInputRef.current?.click()}
                  className="min-h-[44px] px-3 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-slate-200/80 dark:hover:bg-[#3A3A3C] text-xs font-semibold text-[#111827] dark:text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Restore JSON</span>
                </button>
              </div>

              {backupFeedback && (
                <p
                  className={`text-xs font-medium ${
                    backupFeedback.type === 'success'
                      ? 'text-[#059669] dark:text-emerald-400'
                      : 'text-[#DC2626] dark:text-rose-400'
                  }`}
                >
                  {backupFeedback.text}
                </p>
              )}

              <div className="pt-2 border-t border-slate-100 dark:border-white/[0.08]">
                {confirmReset ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[#DC2626] dark:text-rose-400 font-medium">
                      Reset all logs &amp; profile?
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onResetData();
                          setConfirmReset(false);
                        }}
                        className="min-h-[36px] px-3 rounded-lg bg-[#DC2626] text-white text-xs font-semibold cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="min-h-[40px] text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#DC2626] dark:hover:text-rose-400 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Local Data</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Open Source & GitHub Repository */}
          <section
            aria-label="Open Source Repository"
            className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-5 sm:p-6"
          >
            <a
              href="https://github.com/Jxestar/Nourish"
              target="_blank"
              rel="noopener noreferrer"
              className="group min-h-[48px] flex items-center justify-between gap-3 rounded-2xl -m-1.5 p-1.5 hover:bg-[#F2F2F7]/70 dark:hover:bg-[#2C2C2E]/70 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] flex items-center justify-center text-[#111827] dark:text-white shrink-0">
                  <Github className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#111827] dark:text-white">
                    GitHub Repository
                  </p>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] truncate">
                    github.com/Jxestar/Nourish
                  </p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] group-hover:text-[#111827] dark:group-hover:text-white transition-colors shrink-0" />
            </a>
          </section>
        </div>
      </div>
    </div>
  );
};
