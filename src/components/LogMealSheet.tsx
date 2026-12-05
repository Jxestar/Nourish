import React, {useMemo, useRef, useState} from 'react';
import {
  Camera,
  Check,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {FOOD_DATABASE} from '../data/foodDatabase';
import type {
  AnalyzedMealItem,
  FoodCatalogItem,
  FoodEntry,
  MealType,
} from '../types/nutrition';

interface LogMealSheetProps {
  open: boolean;
  selectedDate: string;
  initialMealType: MealType;
  favorites: FoodCatalogItem[];
  onClose: () => void;
  onAddEntries: (entries: Array<Omit<FoodEntry, 'id' | 'timestamp'>>) => void;
  onToggleFavorite: (item: FoodCatalogItem) => void;
}

type LogMode = 'search' | 'ai' | 'manual';

const MEAL_OPTIONS: Array<{key: MealType; label: string}> = [
  {key: 'breakfast', label: 'Breakfast'},
  {key: 'lunch', label: 'Lunch'},
  {key: 'dinner', label: 'Dinner'},
  {key: 'snacks', label: 'Snacks'},
];

const CATEGORIES = [
  'All',
  'Favorites',
  'Breakfast',
  'Meals',
  'Protein',
  'Grains',
  'Produce',
  'Dairy',
  'Snacks',
  'Drinks',
] as const;

const SERVING_MULTIPLIERS = [0.5, 1, 1.5, 2];

const AI_EXAMPLE_PROMPTS = [
  'Two poached eggs on sourdough toast with half an avocado and iced oat latte',
  'Grilled salmon fillet with 1 cup jasmine rice and steamed broccoli',
  'Chicken burrito bowl with black beans, brown rice, salsa, and guacamole',
];

async function compressImageToDataUrl(file: File): Promise<{base64: string; mimeType: string}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const maxSide = 1024;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({base64: String(reader.result || ''), mimeType: file.type || 'image/jpeg'});
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        resolve({base64: compressed, mimeType: 'image/jpeg'});
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export const LogMealSheet: React.FC<LogMealSheetProps> = ({
  open,
  selectedDate,
  initialMealType,
  favorites,
  onClose,
  onAddEntries,
  onToggleFavorite,
}) => {
  const [mealType, setMealType] = useState<MealType>(initialMealType);
  const [mode, setMode] = useState<LogMode>('search');

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [multiplier, setMultiplier] = useState(1);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [aiDescription, setAiDescription] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoMime, setPhotoMime] = useState<string>('image/jpeg');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiItems, setAiItems] = useState<AnalyzedMealItem[]>([]);

  const [manualForm, setManualForm] = useState({
    name: '',
    servingLabel: '1 serving',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    fiber: '',
    saveFavorite: false,
  });
  const [manualError, setManualError] = useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setMealType(initialMealType);
    }
  }, [open, initialMealType]);

  const favoriteIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);

  const filteredFoods = useMemo(() => {
    const baseList =
      category === 'Favorites'
        ? favorites
        : category === 'All'
          ? [
              ...favorites.filter((fav) => !FOOD_DATABASE.some((item) => item.id === fav.id)),
              ...FOOD_DATABASE,
            ]
          : FOOD_DATABASE.filter((item) => item.category === category);

    const q = query.trim().toLowerCase();
    if (!q) return baseList;
    return baseList.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.servingLabel.toLowerCase().includes(q),
    );
  }, [category, favorites, query]);

  if (!open) return null;

  const handleQuickAddCatalog = (item: FoodCatalogItem) => {
    const scale = multiplier;
    onAddEntries([
      {
        date: selectedDate,
        mealType,
        name: item.name,
        servingLabel: scale === 1 ? item.servingLabel : `${scale}× ${item.servingLabel}`,
        calories: Math.round(item.calories * scale),
        protein: Math.round(item.protein * scale * 10) / 10,
        carbs: Math.round(item.carbs * scale * 10) / 10,
        fat: Math.round(item.fat * scale * 10) / 10,
        fiber: item.fiber ? Math.round(item.fiber * scale * 10) / 10 : undefined,
        source: 'search',
      },
    ]);
    setJustAddedId(item.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === item.id ? null : curr));
    }, 900);
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAiError(null);
    try {
      const {base64, mimeType} = await compressImageToDataUrl(file);
      setPhotoPreview(base64);
      setPhotoMime(mimeType);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Could not load that image.');
    }
    e.target.value = '';
  };

  const handleAnalyzeMeal = async () => {
    if (!aiDescription.trim() && !photoPreview) {
      setAiError('Upload a meal photo or describe what you ate first.');
      return;
    }
    setIsAnalyzing(true);
    setAiError(null);
    setAiSummary(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 35000);

    try {
      const response = await fetch('/api/analyze-meal', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        signal: controller.signal,
        body: JSON.stringify({
          description: aiDescription.trim(),
          imageBase64: photoPreview ?? undefined,
          mimeType: photoMime,
        }),
      });
      const rawText = await response.text();
      let data: {
        error?: string;
        summary?: string;
        items?: AnalyzedMealItem[];
      } | null = null;
      if (rawText) {
        try {
          data = JSON.parse(rawText) as {
            error?: string;
            summary?: string;
            items?: AnalyzedMealItem[];
          };
        } catch {
          data = null;
        }
      }

      if (!data) {
        if (response.status === 502 || response.status === 503 || response.status === 504) {
          setAiError(
            `The AI scanner server is waking up (HTTP ${response.status}). Wait a few seconds and try again.`,
          );
        } else if (response.status === 404 || response.status === 405) {
          setAiError(
            `The AI scanner API was not found (HTTP ${response.status}). Make sure the app is hosted as a Node.js Web Service.`,
          );
        } else {
          setAiError(
            `The AI scanner endpoint returned an unexpected response (HTTP ${response.status}). Please try again.`,
          );
        }
        return;
      }

      if (!response.ok) {
        setAiError(data.error || `Unable to analyze this meal right now (HTTP ${response.status}).`);
        return;
      }

      if (!data.items || data.items.length === 0) {
        setAiError('No food items were detected. Try adding a short meal description.');
        return;
      }

      setAiSummary(data.summary || 'Review and adjust estimates before logging.');
      setAiItems(data.items);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setAiError('The AI scan took too long to respond. Please try again with a smaller photo or shorter description.');
      } else {
        setAiError(
          'Could not reach the meal scanner service. Check your connection or use Search / Manual entry.',
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsAnalyzing(false);
    }
  };

  const updateAiItem = (index: number, patch: Partial<AnalyzedMealItem>) => {
    setAiItems((prev) => prev.map((item, idx) => (idx === index ? {...item, ...patch} : item)));
  };

  const removeAiItem = (index: number) => {
    setAiItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleLogAiItems = () => {
    if (aiItems.length === 0) return;
    onAddEntries(
      aiItems.map((item) => ({
        date: selectedDate,
        mealType,
        name: item.name,
        servingLabel: item.servingLabel,
        calories: Math.max(0, Math.round(item.calories)),
        protein: Math.max(0, Math.round(item.protein * 10) / 10),
        carbs: Math.max(0, Math.round(item.carbs * 10) / 10),
        fat: Math.max(0, Math.round(item.fat * 10) / 10),
        fiber: item.fiber,
        source: 'ai',
      })),
    );
    setAiItems([]);
    setAiDescription('');
    setPhotoPreview(null);
    setAiSummary(null);
    onClose();
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = manualForm.name.trim();
    if (!cleanName) {
      setManualError('Enter a meal or food name.');
      return;
    }
    const protein = Math.max(0, Number.parseFloat(manualForm.protein) || 0);
    const carbs = Math.max(0, Number.parseFloat(manualForm.carbs) || 0);
    const fat = Math.max(0, Number.parseFloat(manualForm.fat) || 0);
    const fiber = Math.max(0, Number.parseFloat(manualForm.fiber) || 0);
    const enteredCals = Number.parseFloat(manualForm.calories);
    const calories =
      !Number.isNaN(enteredCals) && enteredCals > 0
        ? Math.round(enteredCals)
        : Math.round(protein * 4 + carbs * 4 + fat * 9);

    if (calories <= 0 && protein === 0 && carbs === 0 && fat === 0) {
      setManualError('Enter calories or at least one macronutrient.');
      return;
    }

    const entryPayload: Omit<FoodEntry, 'id' | 'timestamp'> = {
      date: selectedDate,
      mealType,
      name: cleanName,
      servingLabel: manualForm.servingLabel.trim() || '1 serving',
      calories,
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
      fiber: fiber > 0 ? Math.round(fiber * 10) / 10 : undefined,
      source: 'manual',
    };

    onAddEntries([entryPayload]);

    if (manualForm.saveFavorite) {
      onToggleFavorite({
        id: `custom_${Date.now()}`,
        name: entryPayload.name,
        servingLabel: entryPayload.servingLabel,
        calories: entryPayload.calories,
        protein: entryPayload.protein,
        carbs: entryPayload.carbs,
        fat: entryPayload.fat,
        fiber: entryPayload.fiber,
        category: 'Meals',
      });
    }

    setManualError(null);
    setManualForm({
      name: '',
      servingLabel: '1 serving',
      calories: '',
      protein: '',
      carbs: '',
      fat: '',
      fiber: '',
      saveFavorite: false,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-meal-sheet-title"
    >
      <div className="w-full sm:max-w-xl max-h-[90dvh] rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#1C1C1E] shadow-2xl border border-slate-900/[0.06] dark:border-white/10 flex flex-col overflow-hidden">
        <div className="px-5 pt-3 pb-4 border-b border-slate-100 dark:border-white/[0.08] shrink-0">
          <div className="w-10 h-1.5 bg-slate-200 dark:bg-white/20 rounded-full mx-auto mb-3 sm:hidden" />

          <div className="flex items-center justify-between gap-3">
            <h2
              id="log-meal-sheet-title"
              className="text-lg font-bold text-[#111827] dark:text-white"
            >
              Log Meal
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close meal logger"
              className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#6B7280] dark:text-[#9CA3AF] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className="mt-3 grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E]"
            role="group"
            aria-label="Select meal slot"
          >
            {MEAL_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setMealType(opt.key)}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  mealType === opt.key
                    ? 'bg-white dark:bg-[#1C1C1E] text-[#111827] dark:text-white shadow-xs'
                    : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div
            className="mt-2.5 grid grid-cols-3 gap-1.5"
            role="tablist"
            aria-label="Logging method"
          >
            {(
              [
                {key: 'search', label: 'Search'},
                {key: 'ai', label: 'AI Scan'},
                {key: 'manual', label: 'Manual'},
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={mode === tab.key}
                onClick={() => setMode(tab.key)}
                className={`min-h-[42px] rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === tab.key
                    ? 'bg-[#111827] dark:bg-white text-white dark:text-[#111827]'
                    : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#374151] dark:text-[#D1D5DB] hover:bg-slate-200/70 dark:hover:bg-[#3A3A3C]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {mode === 'search' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search foods, meals, or drinks..."
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm text-[#111827] dark:text-white placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      category === cat
                        ? 'bg-[#E11D48] text-white'
                        : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#374151] dark:text-[#D1D5DB] hover:bg-slate-200/70 dark:hover:bg-[#3A3A3C]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[#6B7280] dark:text-[#9CA3AF] font-medium">Portion size</span>
                <div className="flex items-center gap-1">
                  {SERVING_MULTIPLIERS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMultiplier(m)}
                      className={`min-h-[34px] px-2.5 rounded-lg font-semibold tabular-nums transition-colors cursor-pointer ${
                        multiplier === m
                          ? 'bg-[#111827] dark:bg-white text-white dark:text-[#111827]'
                          : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#374151] dark:text-[#D1D5DB] hover:bg-slate-200/70 dark:hover:bg-[#3A3A3C]'
                      }`}
                    >
                      {m}×
                    </button>
                  ))}
                </div>
              </div>

              {filteredFoods.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                    No matching foods in the library.
                  </p>
                  <button
                    type="button"
                    onClick={() => setMode('ai')}
                    className="mt-2 min-h-[44px] px-4 text-xs font-semibold text-[#E11D48] dark:text-[#FF375F] cursor-pointer"
                  >
                    Try AI Meal Scan instead
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-white/[0.08] -mx-5">
                  {filteredFoods.map((item) => {
                    const isFav = favoriteIds.has(item.id);
                    const scaledCals = Math.round(item.calories * multiplier);
                    const scaledP = Math.round(item.protein * multiplier * 10) / 10;
                    const scaledC = Math.round(item.carbs * multiplier * 10) / 10;
                    const scaledF = Math.round(item.fat * multiplier * 10) / 10;
                    const added = justAddedId === item.id;

                    return (
                      <li
                        key={item.id}
                        className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-white/[0.03] transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#111827] dark:text-white truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 tabular-nums">
                            {multiplier === 1
                              ? item.servingLabel
                              : `${multiplier}× ${item.servingLabel}`}{' '}
                            · {scaledCals} kcal
                          </p>
                          <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 tabular-nums">
                            {scaledP}g P / {scaledC}g C / {scaledF}g F
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(item)}
                            aria-label={
                              isFav ? `Remove ${item.name} from favorites` : `Favorite ${item.name}`
                            }
                            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                              isFav
                                ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/15'
                                : 'text-slate-300 dark:text-white/20 hover:text-[#6B7280] dark:hover:text-white/60 hover:bg-slate-100 dark:hover:bg-white/10'
                            }`}
                          >
                            <Star className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleQuickAddCatalog(item)}
                            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                              added
                                ? 'bg-[#059669] text-white'
                                : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E11D48] text-[#111827] dark:text-white hover:text-white'
                            }`}
                          >
                            {added ? (
                              <>
                                <Check className="w-4 h-4" />
                                <span>Added</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-4 h-4" />
                                <span>Add</span>
                              </>
                            )}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {mode === 'ai' && (
            <div className="space-y-4">
              <div>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                {photoPreview ? (
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#2C2C2E]">
                    <img
                      src={photoPreview}
                      alt="Selected meal preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-44 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotoPreview(null)}
                      aria-label="Remove meal photo"
                      className="absolute top-2.5 right-2.5 min-h-[36px] min-w-[36px] rounded-xl bg-black/65 text-white flex items-center justify-center hover:bg-black/80 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="w-full min-h-[96px] rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-[#F2F2F7]/70 dark:bg-[#2C2C2E]/60 hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C2E] p-4 flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer"
                  >
                    <Camera className="w-5 h-5 text-[#E11D48] dark:text-[#FF375F]" />
                    <span className="text-sm font-semibold text-[#111827] dark:text-white">
                      Take or Upload a Meal Photo
                    </span>
                    <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      Optional — or describe your meal below
                    </span>
                  </button>
                )}
              </div>

              <div>
                <label
                  htmlFor="ai-meal-desc"
                  className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                >
                  Describe your meal
                </label>
                <textarea
                  id="ai-meal-desc"
                  rows={3}
                  value={aiDescription}
                  onChange={(e) => setAiDescription(e.target.value)}
                  placeholder="e.g. Grilled chicken salad with avocado, olive oil dressing, and a slice of sourdough"
                  className="w-full p-3.5 rounded-2xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm text-[#111827] dark:text-white placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30 resize-none"
                />
                <div className="mt-2 flex flex-wrap gap-3">
                  {AI_EXAMPLE_PROMPTS.map((example, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAiDescription(example)}
                      className="text-left text-[11px] text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-white underline decoration-slate-300 dark:decoration-white/25 underline-offset-2 cursor-pointer"
                    >
                      Try example {idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={handleAnalyzeMeal}
                className="w-full min-h-[48px] rounded-xl bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Estimating calories &amp; macros...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Analyze Meal</span>
                  </>
                )}
              </button>

              {aiError && (
                <div
                  role="alert"
                  className="rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 px-4 py-3 text-xs text-[#BE123C] dark:text-rose-300"
                >
                  {aiError}
                </div>
              )}

              {aiItems.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-white/[0.08] space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#111827] dark:text-white">
                      Detected Items
                    </h3>
                    {aiSummary && (
                      <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                        {aiSummary}
                      </p>
                    )}
                  </div>

                  <div className="space-y-3">
                    {aiItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl bg-[#F2F2F7]/80 dark:bg-[#2C2C2E] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => updateAiItem(idx, {name: e.target.value})}
                            className="flex-1 min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-[#1C1C1E] text-sm font-semibold text-[#111827] dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => removeAiItem(idx)}
                            aria-label={`Remove ${item.name}`}
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#DC2626] dark:hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-4 gap-2">
                          {(
                            [
                              ['calories', 'kcal'],
                              ['protein', 'P (g)'],
                              ['carbs', 'C (g)'],
                              ['fat', 'F (g)'],
                            ] as const
                          ).map(([field, lbl]) => (
                            <label key={field} className="block">
                              <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                                {lbl}
                              </span>
                              <input
                                type="number"
                                min="0"
                                step={field === 'calories' ? '1' : '0.1'}
                                value={item[field]}
                                onChange={(e) =>
                                  updateAiItem(idx, {[field]: Number(e.target.value) || 0})
                                }
                                className="mt-0.5 w-full min-h-[36px] px-2 rounded-lg bg-white dark:bg-[#1C1C1E] text-xs font-bold tabular-nums text-[#111827] dark:text-white"
                              />
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleLogAiItems}
                    className="w-full min-h-[48px] rounded-xl bg-[#111827] dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-[#111827] text-sm font-semibold transition-colors cursor-pointer tabular-nums"
                  >
                    Add {aiItems.length} Item{aiItems.length === 1 ? '' : 's'} (
                    {aiItems.reduce((s, i) => s + Math.round(i.calories), 0)} kcal) to{' '}
                    {mealType.charAt(0).toUpperCase() + mealType.slice(1)}
                  </button>
                </div>
              )}
            </div>
          )}

          {mode === 'manual' && (
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
                    Food or Meal Name
                  </span>
                  <input
                    type="text"
                    required
                    value={manualForm.name}
                    onChange={(e) => setManualForm((f) => ({...f, name: e.target.value}))}
                    placeholder="e.g. Homemade Protein Bowl"
                    className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm text-[#111827] dark:text-white placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
                    Serving Size
                  </span>
                  <input
                    type="text"
                    value={manualForm.servingLabel}
                    onChange={(e) => setManualForm((f) => ({...f, servingLabel: e.target.value}))}
                    placeholder="e.g. 1 bowl (350 g)"
                    className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm text-[#111827] dark:text-white placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <label className="block col-span-2 sm:col-span-1">
                  <span className="text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]">
                    Calories (kcal)
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={manualForm.calories}
                    onChange={(e) => setManualForm((f) => ({...f, calories: e.target.value}))}
                    placeholder="Auto from macros"
                    className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-semibold tabular-nums text-[#111827] dark:text-white placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                    Protein (g)
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={manualForm.protein}
                    onChange={(e) => setManualForm((f) => ({...f, protein: e.target.value}))}
                    placeholder="0"
                    className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-semibold tabular-nums text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#D97706] dark:text-amber-400">
                    Carbs (g)
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={manualForm.carbs}
                    onChange={(e) => setManualForm((f) => ({...f, carbs: e.target.value}))}
                    placeholder="0"
                    className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-semibold tabular-nums text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#D97706]/30"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#059669] dark:text-emerald-400">
                    Fat (g)
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={manualForm.fat}
                    onChange={(e) => setManualForm((f) => ({...f, fat: e.target.value}))}
                    placeholder="0"
                    className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-semibold tabular-nums text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                    Fiber (g, opt.)
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={manualForm.fiber}
                    onChange={(e) => setManualForm((f) => ({...f, fiber: e.target.value}))}
                    placeholder="0"
                    className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] text-sm font-semibold tabular-nums text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-400/30"
                  />
                </label>
              </div>

              <label className="flex items-center gap-2.5 min-h-[44px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={manualForm.saveFavorite}
                  onChange={(e) => setManualForm((f) => ({...f, saveFavorite: e.target.checked}))}
                  className="w-4 h-4 rounded accent-[#E11D48]"
                />
                <span className="text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                  Save to Favorites for faster future logging
                </span>
              </label>

              {manualError && (
                <p className="text-xs font-medium text-[#DC2626] dark:text-rose-400">
                  {manualError}
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#111827] dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-[#111827] text-sm font-semibold transition-colors cursor-pointer"
              >
                Save to {mealType.charAt(0).toUpperCase() + mealType.slice(1)}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
