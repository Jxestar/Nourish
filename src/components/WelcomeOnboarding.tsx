import React, {useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Droplets,
  Flame,
  Github,
  Loader2,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import type {
  ActivityLevel,
  BiologicalSex,
  CalculatedNutritionPlan,
  FitnessGoal,
  UserProfile,
} from '../types/nutrition';

interface WelcomeOnboardingProps {
  initialProfile: UserProfile;
  signedInEmail?: string | null;
  authBusy?: boolean;
  authError?: string | null;
  onSignInWithGoogle?: () => void;
  onComplete: (
    profile: Omit<UserProfile, 'onboardingCompleted'>,
    plan?: CalculatedNutritionPlan,
  ) => void;
  onSkip: () => void;
}

const GOAL_OPTIONS: Array<{
  key: FitnessGoal;
  title: string;
  subtitle: string;
}> = [
  {
    key: 'lose_weight',
    title: 'Lose Weight',
    subtitle: 'Sustainable calorie deficit with higher protein to preserve lean mass',
  },
  {
    key: 'maintain_weight',
    title: 'Maintain Weight',
    subtitle: 'Balanced daily calories matched to your energy expenditure',
  },
  {
    key: 'gain_muscle',
    title: 'Gain Muscle',
    subtitle: 'Lean hypertrophy surplus paired with elevated daily protein',
  },
  {
    key: 'gain_weight',
    title: 'Gain Weight',
    subtitle: 'Steady daily calorie surplus to build healthy body weight',
  },
  {
    key: 'recomposition',
    title: 'Body Recomposition',
    subtitle: 'Build muscle while gradually trimming body fat near maintenance',
  },
];

const ACTIVITY_OPTIONS: Array<{
  key: ActivityLevel;
  label: string;
  detail: string;
}> = [
  {key: 'sedentary', label: 'Sedentary', detail: 'Desk job, little structured exercise'},
  {key: 'light', label: 'Lightly Active', detail: 'Light workouts or brisk walks 1–3×/wk'},
  {key: 'moderate', label: 'Moderately Active', detail: 'Exercise or sports 3–5×/wk'},
  {key: 'active', label: 'Very Active', detail: 'Hard training 6–7×/wk or physical work'},
  {key: 'athlete', label: 'Athlete', detail: 'Intense daily or twice-daily sessions'},
];

const SEX_OPTIONS: Array<{key: BiologicalSex; label: string}> = [
  {key: 'female', label: 'Female'},
  {key: 'male', label: 'Male'},
  {key: 'unspecified', label: 'Prefer not to say'},
];

export const WelcomeOnboarding: React.FC<WelcomeOnboardingProps> = ({
  initialProfile,
  signedInEmail,
  authBusy,
  authError,
  onSignInWithGoogle,
  onComplete,
  onSkip,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [unitSystem, setUnitSystem] = useState<'metric' | 'imperial'>('metric');

  const hasSavedProfile = Boolean(
    initialProfile.lastAiPlan ||
      (initialProfile.onboardingCompleted &&
        initialProfile.age > 0 &&
        initialProfile.heightCm > 0 &&
        initialProfile.weightKg > 0),
  );

  const [name, setName] = useState(initialProfile.name);
  const [age, setAge] = useState(
    hasSavedProfile && initialProfile.age > 0 ? String(initialProfile.age) : '',
  );
  const [sex, setSex] = useState<BiologicalSex | ''>(hasSavedProfile ? initialProfile.sex : '');

  // Metric inputs
  const [heightCm, setHeightCm] = useState(
    hasSavedProfile && initialProfile.heightCm > 0 ? String(initialProfile.heightCm) : '',
  );
  const [weightKg, setWeightKg] = useState(
    hasSavedProfile && initialProfile.weightKg > 0 ? String(initialProfile.weightKg) : '',
  );
  const [targetWeightKg, setTargetWeightKg] = useState(
    initialProfile.targetWeightKg ? String(initialProfile.targetWeightKg) : '',
  );

  // Imperial inputs synced cleanly
  const initialTotalInches =
    hasSavedProfile && initialProfile.heightCm > 0
      ? Math.round(initialProfile.heightCm / 2.54)
      : null;
  const [heightFt, setHeightFt] = useState(
    initialTotalInches !== null ? String(Math.floor(initialTotalInches / 12)) : '',
  );
  const [heightIn, setHeightIn] = useState(
    initialTotalInches !== null ? String(initialTotalInches % 12) : '',
  );
  const [weightLbs, setWeightLbs] = useState(
    hasSavedProfile && initialProfile.weightKg > 0
      ? String(Math.round(initialProfile.weightKg * 2.20462))
      : '',
  );
  const [targetWeightLbs, setTargetWeightLbs] = useState(
    initialProfile.targetWeightKg
      ? String(Math.round(initialProfile.targetWeightKg * 2.20462))
      : '',
  );

  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(initialProfile.activityLevel);
  const [goal, setGoal] = useState<FitnessGoal>(initialProfile.goal);

  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<CalculatedNutritionPlan | null>(null);

  const switchUnitSystem = (next: 'metric' | 'imperial') => {
    if (next === unitSystem) return;
    if (next === 'imperial') {
      const cm = Number.parseFloat(heightCm);
      if (!Number.isNaN(cm) && cm > 0) {
        const totalIn = Math.round(cm / 2.54);
        setHeightFt(String(Math.floor(totalIn / 12)));
        setHeightIn(String(totalIn % 12));
      } else {
        setHeightFt('');
        setHeightIn('');
      }
      const kg = Number.parseFloat(weightKg);
      setWeightLbs(!Number.isNaN(kg) && kg > 0 ? String(Math.round(kg * 2.20462)) : '');
      const tKg = Number.parseFloat(targetWeightKg);
      setTargetWeightLbs(!Number.isNaN(tKg) && tKg > 0 ? String(Math.round(tKg * 2.20462)) : '');
    } else {
      const hasImperialHeight = heightFt.trim() !== '' || heightIn.trim() !== '';
      if (hasImperialHeight) {
        const ft = Number.parseFloat(heightFt) || 0;
        const inches = Number.parseFloat(heightIn) || 0;
        const totalCm = Math.round((ft * 12 + inches) * 2.54);
        setHeightCm(totalCm > 0 ? String(totalCm) : '');
      } else {
        setHeightCm('');
      }
      const lbs = Number.parseFloat(weightLbs);
      setWeightKg(
        !Number.isNaN(lbs) && lbs > 0 ? String(Math.round((lbs / 2.20462) * 10) / 10) : '',
      );
      const tLbs = Number.parseFloat(targetWeightLbs);
      setTargetWeightKg(
        !Number.isNaN(tLbs) && tLbs > 0 ? String(Math.round((tLbs / 2.20462) * 10) / 10) : '',
      );
    }
    setUnitSystem(next);
  };

  const getNormalizedMetrics = () => {
    const resolvedAge = Number.parseInt(age, 10);
    const hasImperialHeight = heightFt.trim() !== '' || heightIn.trim() !== '';
    const resolvedHeightCm =
      unitSystem === 'metric'
        ? Number.parseFloat(heightCm)
        : hasImperialHeight
          ? Math.round(
              ((Number.parseFloat(heightFt) || 0) * 12 + (Number.parseFloat(heightIn) || 0)) *
                2.54,
            )
          : Number.NaN;
    const resolvedWeightKg =
      unitSystem === 'metric'
        ? Number.parseFloat(weightKg)
        : Math.round(((Number.parseFloat(weightLbs) || 0) / 2.20462) * 10) / 10;
    const rawTarget =
      unitSystem === 'metric'
        ? Number.parseFloat(targetWeightKg)
        : Number.parseFloat(targetWeightLbs) / 2.20462;
    const resolvedTargetKg =
      !Number.isNaN(rawTarget) && rawTarget > 0 ? Math.round(rawTarget * 10) / 10 : undefined;

    return {resolvedAge, resolvedHeightCm, resolvedWeightKg, resolvedTargetKg};
  };

  const handleCalculatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!sex) {
      setError('Please select a gender option to calculate your plan.');
      return;
    }

    const {resolvedAge, resolvedHeightCm, resolvedWeightKg, resolvedTargetKg} =
      getNormalizedMetrics();

    if (
      Number.isNaN(resolvedAge) ||
      resolvedAge < 13 ||
      resolvedAge > 110 ||
      Number.isNaN(resolvedHeightCm) ||
      resolvedHeightCm < 100 ||
      resolvedHeightCm > 250 ||
      Number.isNaN(resolvedWeightKg) ||
      resolvedWeightKg < 30 ||
      resolvedWeightKg > 300
    ) {
      setError('Please enter realistic age, height, and weight values to calculate your plan.');
      return;
    }

    setIsCalculating(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch('/api/calculate-plan', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        signal: controller.signal,
        body: JSON.stringify({
          age: resolvedAge,
          sex,
          heightCm: resolvedHeightCm,
          weightKg: resolvedWeightKg,
          targetWeightKg: resolvedTargetKg,
          activityLevel,
          goal,
        }),
      });

      const rawText = await response.text();
      let data: (Partial<CalculatedNutritionPlan> & {error?: string}) | null = null;
      if (rawText) {
        try {
          data = JSON.parse(rawText) as Partial<CalculatedNutritionPlan> & {error?: string};
        } catch {
          data = null;
        }
      }

      if (!data) {
        if (response.status === 502 || response.status === 503 || response.status === 504) {
          setError(
            `The AI server is waking up (HTTP ${response.status}). Wait a few seconds and try again.`,
          );
        } else if (response.status === 404 || response.status === 405) {
          setError(
            `The AI calculator API was not found (HTTP ${response.status}). Make sure the app is hosted as a Node.js Web Service, not a Static Site.`,
          );
        } else {
          setError(
            `Could not read the AI plan response (HTTP ${response.status}). Please try again.`,
          );
        }
        return;
      }

      if (!response.ok) {
        setError(data.error || `Unable to calculate your nutrition plan right now (HTTP ${response.status}).`);
        return;
      }

      setPlan({
        dailyCalories: data.dailyCalories ?? 2100,
        proteinG: data.proteinG ?? 150,
        carbsG: data.carbsG ?? 220,
        fatG: data.fatG ?? 68,
        dailyWaterMl: data.dailyWaterMl ?? 2500,
        estimatedBmr: data.estimatedBmr ?? 1600,
        estimatedTdee: data.estimatedTdee ?? 2200,
        weeklyPaceLabel: data.weeklyPaceLabel ?? 'Balanced daily target',
        rationale: data.rationale ?? 'Personalized targets tailored to your stats and goal.',
        tips: Array.isArray(data.tips) ? data.tips : [],
        calculatedAt: new Date().toISOString(),
      });
      setStep(2);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('The AI calculation timed out. Please try again.');
      } else {
        setError('Unable to reach the AI nutrition calculator. Check your connection and try again.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsCalculating(false);
    }
  };

  const handleConfirmPlan = () => {
    const {resolvedAge, resolvedHeightCm, resolvedWeightKg, resolvedTargetKg} =
      getNormalizedMetrics();
    onComplete(
      {
        name: name.trim(),
        age: Number.isFinite(resolvedAge) ? resolvedAge : 0,
        sex: sex || 'unspecified',
        heightCm: Number.isFinite(resolvedHeightCm) ? resolvedHeightCm : 0,
        weightKg: Number.isFinite(resolvedWeightKg) ? resolvedWeightKg : 0,
        targetWeightKg: resolvedTargetKg,
        activityLevel,
        goal,
      },
      plan ?? undefined,
    );
  };

  const activeGoalLabel =
    GOAL_OPTIONS.find((g) => g.key === goal)?.title ?? 'Personalized Plan';

  return (
    <div className="min-h-dvh bg-[#F2F2F7] dark:bg-[#000000] text-[#111827] dark:text-[#F9FAFB] flex flex-col">
      {/* Clean Minimal Welcome Header */}
      <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2 flex items-center justify-between gap-4">
        <span className="font-display text-xl font-extrabold tracking-tight text-[#111827] dark:text-white">
          Nourish
        </span>
        <div className="flex items-center gap-2">
          {!signedInEmail && onSignInWithGoogle && (
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignInWithGoogle}
              className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#1C1C1E] border border-slate-900/[0.08] dark:border-white/[0.1] text-xs font-semibold text-[#111827] dark:text-white hover:bg-slate-50 dark:hover:bg-[#2C2C2E] transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {authBusy ? 'Signing in...' : 'Sign in with Google'}
            </button>
          )}
          <button
            type="button"
            onClick={onSkip}
            className="min-h-[44px] px-3 text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            Skip for now
          </button>
        </div>
      </header>

      {authError && (
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-2">
          <p role="alert" className="text-xs font-medium text-[#DC2626] dark:text-rose-400">
            {authError}
          </p>
        </div>
      )}

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-14">
        {step === 1 ? (
          <form onSubmit={handleCalculatePlan} className="space-y-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold text-[#E11D48] dark:text-[#FF375F]">
                Welcome to Nourish · Step 1 of 2
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] dark:text-white">
                Build your daily calorie &amp; macro target
              </h1>
              <p className="text-sm sm:text-base text-[#6B7280] dark:text-[#9CA3AF]">
                Share your age, height, weight, and goal. Our AI dietitian calculates personalized
                daily calories, macronutrients, and hydration goals.
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#4B5563] dark:text-[#D1D5DB]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="w-4 h-4 text-[#059669] dark:text-emerald-400 shrink-0" />
                  <span>
                    100% completely free &amp; open source · We do not store your data — your data
                    is saved locally on your device.
                  </span>
                </span>
                <a
                  href="https://github.com/Jxestar/Nourish"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#111827] dark:text-white hover:text-[#E11D48] dark:hover:text-[#FF375F] transition-colors"
                >
                  <Github className="w-3.5 h-3.5" />
                  <span>View on GitHub</span>
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Card: Body Measurements & Activity */}
              <section
                aria-label="Body Measurements"
                className="lg:col-span-7 bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-5 sm:p-7 space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-[#E11D48] dark:text-[#FF375F]" />
                    <h2 className="text-base font-bold text-[#111827] dark:text-white">
                      Your Measurements
                    </h2>
                  </div>

                  <div
                    className="inline-flex p-1 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E]"
                    role="group"
                    aria-label="Measurement units"
                  >
                    {(
                      [
                        {key: 'metric', label: 'cm / kg'},
                        {key: 'imperial', label: 'ft / lbs'},
                      ] as const
                    ).map((u) => (
                      <button
                        key={u.key}
                        type="button"
                        onClick={() => switchUnitSystem(u.key)}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          unitSystem === u.key
                            ? 'bg-white dark:bg-[#1C1C1E] text-[#111827] dark:text-white shadow-xs'
                            : 'text-[#6B7280] dark:text-[#9CA3AF]'
                        }`}
                      >
                        {u.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
                      First Name (optional)
                    </span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Alex"
                      className="mt-1.5 w-full min-h-[46px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm text-[#111827] dark:text-white placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
                      Age (years)
                    </span>
                    <input
                      type="number"
                      required
                      min="13"
                      max="110"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="e.g. 28"
                      className="mt-1.5 w-full min-h-[46px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-semibold tabular-nums text-[#111827] dark:text-white placeholder:font-normal placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30"
                    />
                  </label>
                </div>

                {/* Gender / Sex selector for BMR accuracy */}
                <div>
                  <span className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5">
                    Gender (e.g. Female, Male — used for BMR accuracy)
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {SEX_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        aria-pressed={sex === opt.key}
                        onClick={() => setSex(opt.key)}
                        className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          sex === opt.key
                            ? 'bg-[#111827] dark:bg-white text-white dark:text-[#111827]'
                            : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#374151] dark:text-[#D1D5DB] hover:bg-slate-200/70 dark:hover:bg-[#3A3A3C]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Height & Weights */}
                {unitSystem === 'metric' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <label className="block">
                      <span className="text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
                        Height (cm)
                      </span>
                      <input
                        type="number"
                        required
                        min="100"
                        max="250"
                        value={heightCm}
                        onChange={(e) => setHeightCm(e.target.value)}
                        placeholder="e.g. 173"
                        className="mt-1.5 w-full min-h-[46px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-semibold tabular-nums text-[#111827] dark:text-white placeholder:font-normal placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
                        Current Weight (kg)
                      </span>
                      <input
                        type="number"
                        required
                        min="30"
                        max="300"
                        step="0.1"
                        value={weightKg}
                        onChange={(e) => setWeightKg(e.target.value)}
                        placeholder="e.g. 71"
                        className="mt-1.5 w-full min-h-[46px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-semibold tabular-nums text-[#111827] dark:text-white placeholder:font-normal placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                        Target Weight (kg, opt.)
                      </span>
                      <input
                        type="number"
                        min="30"
                        max="300"
                        step="0.1"
                        value={targetWeightKg}
                        onChange={(e) => setTargetWeightKg(e.target.value)}
                        placeholder="e.g. 68"
                        className="mt-1.5 w-full min-h-[46px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-semibold tabular-nums text-[#111827] dark:text-white placeholder:font-normal placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30"
                      />
                    </label>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <label className="block">
                      <span className="text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
                        Height (ft)
                      </span>
                      <input
                        type="number"
                        required
                        min="3"
                        max="8"
                        value={heightFt}
                        onChange={(e) => setHeightFt(e.target.value)}
                        placeholder="e.g. 5"
                        className="mt-1.5 w-full min-h-[46px] px-3 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-semibold tabular-nums text-[#111827] dark:text-white placeholder:font-normal placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
                        Inches (in)
                      </span>
                      <input
                        type="number"
                        required
                        min="0"
                        max="11"
                        value={heightIn}
                        onChange={(e) => setHeightIn(e.target.value)}
                        placeholder="e.g. 8"
                        className="mt-1.5 w-full min-h-[46px] px-3 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-semibold tabular-nums text-[#111827] dark:text-white placeholder:font-normal placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
                        Weight (lbs)
                      </span>
                      <input
                        type="number"
                        required
                        min="66"
                        max="660"
                        value={weightLbs}
                        onChange={(e) => setWeightLbs(e.target.value)}
                        placeholder="e.g. 156"
                        className="mt-1.5 w-full min-h-[46px] px-3 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-semibold tabular-nums text-[#111827] dark:text-white placeholder:font-normal placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                        Target (lbs)
                      </span>
                      <input
                        type="number"
                        min="66"
                        max="660"
                        value={targetWeightLbs}
                        onChange={(e) => setTargetWeightLbs(e.target.value)}
                        placeholder="e.g. 150"
                        className="mt-1.5 w-full min-h-[46px] px-3 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-semibold tabular-nums text-[#111827] dark:text-white placeholder:font-normal placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF]"
                      />
                    </label>
                  </div>
                )}

                {/* Activity Level */}
                <div className="pt-2 border-t border-slate-100 dark:border-white/[0.08] space-y-2.5">
                  <span className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
                    Weekly Activity Level
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ACTIVITY_OPTIONS.map((opt) => {
                      const active = activityLevel === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setActivityLevel(opt.key)}
                          className={`min-h-[54px] px-3.5 py-2.5 rounded-2xl text-left transition-colors cursor-pointer border ${
                            active
                              ? 'bg-[#111827] dark:bg-white text-white dark:text-[#111827] border-transparent'
                              : 'bg-[#F2F2F7]/80 dark:bg-[#2C2C2E] text-[#111827] dark:text-white border-transparent hover:bg-slate-200/70 dark:hover:bg-[#3A3A3C]'
                          }`}
                        >
                          <p className="text-xs font-bold">{opt.label}</p>
                          <p
                            className={`text-[11px] mt-0.5 ${
                              active
                                ? 'text-slate-300 dark:text-slate-600'
                                : 'text-[#6B7280] dark:text-[#9CA3AF]'
                            }`}
                          >
                            {opt.detail}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Right Card: Goal Selection & AI Calculate CTA */}
              <section
                aria-label="Primary Nutrition Goal"
                className="lg:col-span-5 bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-5 sm:p-7 space-y-5"
              >
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-[#E11D48] dark:text-[#FF375F]" />
                  <h2 className="text-base font-bold text-[#111827] dark:text-white">
                    Choose Your Goal
                  </h2>
                </div>

                <div className="space-y-2.5">
                  {GOAL_OPTIONS.map((opt) => {
                    const active = goal === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setGoal(opt.key)}
                        className={`w-full min-h-[60px] p-3.5 rounded-2xl text-left transition-colors cursor-pointer flex items-start justify-between gap-3 border ${
                          active
                            ? 'bg-rose-50/80 dark:bg-rose-500/15 border-[#E11D48] dark:border-[#FF375F]'
                            : 'bg-[#F2F2F7]/70 dark:bg-[#2C2C2E] border-transparent hover:bg-slate-200/70 dark:hover:bg-[#3A3A3C]'
                        }`}
                      >
                        <div>
                          <p className="text-sm font-bold text-[#111827] dark:text-white">
                            {opt.title}
                          </p>
                          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                            {opt.subtitle}
                          </p>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            active
                              ? 'bg-[#E11D48] text-white'
                              : 'border border-slate-300 dark:border-white/25'
                          }`}
                        >
                          {active && <Check className="w-3 h-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 px-4 py-3 text-xs text-[#BE123C] dark:text-rose-300"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isCalculating}
                  className="w-full min-h-[52px] rounded-2xl bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.99] cursor-pointer"
                >
                  {isCalculating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Calculating your daily plan...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Calculate Daily Calories with AI</span>
                    </>
                  )}
                </button>
              </section>
            </div>
          </form>
        ) : (
          plan && (
            <div className="space-y-6 max-w-3xl mx-auto">
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Edit Measurements</span>
                </button>
                <p className="text-xs font-semibold text-[#E11D48] dark:text-[#FF375F]">
                  Step 2 of 2 · {activeGoalLabel}
                </p>
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] dark:text-white">
                  {name.trim()
                    ? `${name.trim()}, here is your daily plan`
                    : 'Your personalized daily nutrition plan'}
                </h1>
                <p className="text-sm sm:text-base text-[#6B7280] dark:text-[#9CA3AF]">
                  {plan.rationale}
                </p>
              </div>

              <section className="bg-white dark:bg-[#1C1C1E] rounded-3xl border border-slate-900/[0.06] dark:border-white/[0.08] p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-100 dark:border-white/[0.08]">
                  <div>
                    <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                      Recommended Daily Intake · {plan.weeklyPaceLabel}
                    </p>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-4xl sm:text-5xl font-extrabold text-[#111827] dark:text-white tabular-nums">
                        {plan.dailyCalories.toLocaleString()}
                      </span>
                      <span className="text-base font-semibold text-[#E11D48] dark:text-[#FF375F]">
                        kcal / day
                      </span>
                    </div>
                  </div>
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] tabular-nums space-y-1 sm:text-right">
                    <p>Estimated BMR · {plan.estimatedBmr.toLocaleString()} kcal</p>
                    <p>Maintenance TDEE · {plan.estimatedTdee.toLocaleString()} kcal</p>
                  </div>
                </div>

                {/* Editable Macro & Water Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  <label className="block rounded-2xl bg-[#F2F2F7]/80 dark:bg-[#2C2C2E] p-3.5">
                    <span className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                      Protein (g)
                    </span>
                    <input
                      type="number"
                      min="30"
                      value={plan.proteinG}
                      onChange={(e) =>
                        setPlan((p) => (p ? {...p, proteinG: Number(e.target.value) || 0} : p))
                      }
                      className="mt-1 w-full bg-transparent text-2xl font-bold tabular-nums text-[#111827] dark:text-white focus:outline-none"
                    />
                  </label>

                  <label className="block rounded-2xl bg-[#F2F2F7]/80 dark:bg-[#2C2C2E] p-3.5">
                    <span className="text-xs font-semibold text-[#D97706] dark:text-amber-400">
                      Carbs (g)
                    </span>
                    <input
                      type="number"
                      min="30"
                      value={plan.carbsG}
                      onChange={(e) =>
                        setPlan((p) => (p ? {...p, carbsG: Number(e.target.value) || 0} : p))
                      }
                      className="mt-1 w-full bg-transparent text-2xl font-bold tabular-nums text-[#111827] dark:text-white focus:outline-none"
                    />
                  </label>

                  <label className="block rounded-2xl bg-[#F2F2F7]/80 dark:bg-[#2C2C2E] p-3.5">
                    <span className="text-xs font-semibold text-[#059669] dark:text-emerald-400">
                      Fat (g)
                    </span>
                    <input
                      type="number"
                      min="20"
                      value={plan.fatG}
                      onChange={(e) =>
                        setPlan((p) => (p ? {...p, fatG: Number(e.target.value) || 0} : p))
                      }
                      className="mt-1 w-full bg-transparent text-2xl font-bold tabular-nums text-[#111827] dark:text-white focus:outline-none"
                    />
                  </label>

                  <label className="block rounded-2xl bg-[#F2F2F7]/80 dark:bg-[#2C2C2E] p-3.5">
                    <span className="text-xs font-semibold text-[#0284C7] dark:text-sky-400 inline-flex items-center gap-1">
                      <Droplets className="w-3.5 h-3.5" />
                      Water (ml)
                    </span>
                    <input
                      type="number"
                      min="1200"
                      step="100"
                      value={plan.dailyWaterMl}
                      onChange={(e) =>
                        setPlan((p) => (p ? {...p, dailyWaterMl: Number(e.target.value) || 0} : p))
                      }
                      className="mt-1 w-full bg-transparent text-2xl font-bold tabular-nums text-[#111827] dark:text-white focus:outline-none"
                    />
                  </label>
                </div>

                {plan.tips.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 dark:border-white/[0.08] space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                      <Flame className="w-4 h-4 text-[#E11D48] dark:text-[#FF375F]" />
                      <span>Tailored Guidance</span>
                    </div>
                    <ul className="space-y-2 text-sm text-[#374151] dark:text-[#D1D5DB]">
                      {plan.tips.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="font-mono text-xs font-semibold text-[#E11D48] dark:text-[#FF375F] mt-0.5 tabular-nums">
                            0{idx + 1}.
                          </span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleConfirmPlan}
                  className="w-full min-h-[52px] rounded-2xl bg-[#111827] dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-[#111827] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Apply Plan &amp; Start Tracking</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </section>
            </div>
          )
        )}
      </main>
    </div>
  );
};
