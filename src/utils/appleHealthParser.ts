import type {FoodEntry, HealthDayMetrics, NourishState, WaterEntry} from '../types/nutrition';
import {getTodayKey, parseDateKey, toDateKey} from './date';

export interface AppleHealthImportResult {
  days: Record<string, HealthDayMetrics>;
  recordCount: number;
  importedDayCount: number;
  summary: string;
}

interface DayAccumulator {
  activeCalories: number;
  steps: number;
  weightsKg: number[];
  heartRates: number[];
  sleepMinutes: number;
  waterMl: number;
}

function getOrCreate(map: Record<string, DayAccumulator>, dateKey: string): DayAccumulator {
  if (!map[dateKey]) {
    map[dateKey] = {
      activeCalories: 0,
      steps: 0,
      weightsKg: [],
      heartRates: [],
      sleepMinutes: 0,
      waterMl: 0,
    };
  }
  return map[dateKey];
}

function extractAttr(tag: string, attrName: string): string | null {
  const pattern = new RegExp(`${attrName}="([^"]*)"`, 'i');
  const match = tag.match(pattern);
  return match ? match[1] : null;
}

function normalizeDatePrefix(rawDate: string | null): string | null {
  if (!rawDate) return null;
  const match = rawDate.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const parsed = new Date(rawDate);
  if (!Number.isNaN(parsed.getTime())) {
    return toDateKey(parsed);
  }
  return null;
}

export function parseAppleHealthXML(xmlText: string): AppleHealthImportResult {
  const accumulators: Record<string, DayAccumulator> = {};
  const recordRegex = /<Record\b[^>]*>/gi;
  let match: RegExpExecArray | null;
  let recordCount = 0;

  while ((match = recordRegex.exec(xmlText)) !== null) {
    const tag = match[0];
    const type = extractAttr(tag, 'type');
    if (!type) continue;

    const startDate = extractAttr(tag, 'startDate');
    const dateKey = normalizeDatePrefix(startDate);
    if (!dateKey) continue;

    const valueStr = extractAttr(tag, 'value');
    const unit = (extractAttr(tag, 'unit') || '').toLowerCase();
    const numericVal = valueStr ? Number.parseFloat(valueStr) : Number.NaN;

    if (type === 'HKQuantityTypeIdentifierStepCount' && !Number.isNaN(numericVal)) {
      getOrCreate(accumulators, dateKey).steps += numericVal;
      recordCount++;
    } else if (type === 'HKQuantityTypeIdentifierActiveEnergyBurned' && !Number.isNaN(numericVal)) {
      const kcal = unit === 'kj' ? numericVal / 4.184 : numericVal;
      getOrCreate(accumulators, dateKey).activeCalories += kcal;
      recordCount++;
    } else if (type === 'HKQuantityTypeIdentifierBodyMass' && !Number.isNaN(numericVal)) {
      const kg = unit === 'lb' || unit === 'lbs' ? numericVal * 0.45359237 : numericVal;
      getOrCreate(accumulators, dateKey).weightsKg.push(kg);
      recordCount++;
    } else if (
      (type === 'HKQuantityTypeIdentifierRestingHeartRate' ||
        type === 'HKQuantityTypeIdentifierHeartRate') &&
      !Number.isNaN(numericVal)
    ) {
      getOrCreate(accumulators, dateKey).heartRates.push(numericVal);
      recordCount++;
    } else if (type === 'HKQuantityTypeIdentifierDietaryWater' && !Number.isNaN(numericVal)) {
      let ml = numericVal;
      if (unit === 'l') ml = numericVal * 1000;
      else if (unit === 'fl_oz_us' || unit === 'oz') ml = numericVal * 29.5735;
      getOrCreate(accumulators, dateKey).waterMl += ml;
      recordCount++;
    } else if (type === 'HKCategoryTypeIdentifierSleepAnalysis') {
      const endDateStr = extractAttr(tag, 'endDate');
      const isAsleep =
        !valueStr ||
        valueStr.toLowerCase().includes('asleep') ||
        valueStr.toLowerCase().includes('inbed');
      if (isAsleep && startDate && endDateStr) {
        const s = new Date(startDate).getTime();
        const e = new Date(endDateStr).getTime();
        if (!Number.isNaN(s) && !Number.isNaN(e) && e > s) {
          getOrCreate(accumulators, dateKey).sleepMinutes += (e - s) / 60000;
          recordCount++;
        }
      }
    }
  }

  const nowIso = new Date().toISOString();
  const days: Record<string, HealthDayMetrics> = {};
  const sortedDates = Object.keys(accumulators).sort();
  let lastKnownWeight = 71.2;

  for (const dateKey of sortedDates) {
    const acc = accumulators[dateKey];
    const avgWeight =
      acc.weightsKg.length > 0
        ? Math.round((acc.weightsKg.reduce((a, b) => a + b, 0) / acc.weightsKg.length) * 10) / 10
        : lastKnownWeight;
    lastKnownWeight = avgWeight;

    const avgHr =
      acc.heartRates.length > 0
        ? Math.round(acc.heartRates.reduce((a, b) => a + b, 0) / acc.heartRates.length)
        : 61;

    days[dateKey] = {
      date: dateKey,
      activeCalories: Math.round(acc.activeCalories),
      steps: Math.round(acc.steps),
      weightKg: avgWeight,
      restingHeartRate: avgHr,
      sleepHours: Math.round((acc.sleepMinutes / 60) * 10) / 10 || 7.2,
      waterSyncedMl: acc.waterMl > 0 ? Math.round(acc.waterMl) : undefined,
      source: 'apple_health_xml',
      lastSyncedAt: nowIso,
    };
  }

  return {
    days,
    recordCount,
    importedDayCount: sortedDates.length,
    summary:
      sortedDates.length > 0
        ? `Imported ${recordCount.toLocaleString()} Apple Health records across ${sortedDates.length} day${sortedDates.length === 1 ? '' : 's'}.`
        : 'No supported Apple Health quantity records were found in that XML file.',
  };
}

export function parseAppleHealthCSV(csvText: string): AppleHealthImportResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      days: {},
      recordCount: 0,
      importedDayCount: 0,
      summary: 'CSV file needs a header row and at least one data row.',
    };
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/['"]/g, ''));
  const findCol = (...candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h.includes(c)));

  const dateIdx = findCol('date', 'day', 'start');
  const activeIdx = findCol('active', 'energy', 'burn', 'kcal');
  const stepsIdx = findCol('step');
  const weightIdx = findCol('weight', 'mass');
  const hrIdx = findCol('heart', 'rhr', 'bpm', 'pulse');
  const sleepIdx = findCol('sleep');
  const waterIdx = findCol('water', 'hydration');

  if (dateIdx === -1) {
    return {
      days: {},
      recordCount: 0,
      importedDayCount: 0,
      summary: 'Could not locate a Date column in the CSV header.',
    };
  }

  const nowIso = new Date().toISOString();
  const days: Record<string, HealthDayMetrics> = {};
  let recordCount = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^["']|["']$/g, ''));
    const dateKey = normalizeDatePrefix(cols[dateIdx] || null);
    if (!dateKey) continue;

    const parseNum = (idx: number, fallback: number) => {
      if (idx === -1) return fallback;
      const n = Number.parseFloat(cols[idx] || '');
      return Number.isNaN(n) ? fallback : n;
    };

    const rawWeight = parseNum(weightIdx, 71.2);
    const weightHeader = weightIdx >= 0 ? headers[weightIdx] : '';
    const weightKg = weightHeader.includes('lb')
      ? Math.round(rawWeight * 0.45359237 * 10) / 10
      : Math.round(rawWeight * 10) / 10;

    days[dateKey] = {
      date: dateKey,
      activeCalories: Math.max(0, Math.round(parseNum(activeIdx, 420))),
      steps: Math.max(0, Math.round(parseNum(stepsIdx, 7800))),
      weightKg,
      restingHeartRate: Math.max(35, Math.round(parseNum(hrIdx, 60))),
      sleepHours: Math.max(0, Math.round(parseNum(sleepIdx, 7.4) * 10) / 10),
      waterSyncedMl: waterIdx >= 0 ? Math.max(0, Math.round(parseNum(waterIdx, 0))) : undefined,
      source: 'csv',
      lastSyncedAt: nowIso,
    };
    recordCount++;
  }

  const importedDayCount = Object.keys(days).length;
  return {
    days,
    recordCount,
    importedDayCount,
    summary:
      importedDayCount > 0
        ? `Imported ${importedDayCount} day${importedDayCount === 1 ? '' : 's'} of Apple Health CSV metrics.`
        : 'No valid date rows could be parsed from the CSV file.',
  };
}

export function generateSampleAppleHealthMetrics(anchorDateKey = getTodayKey()): Record<string, HealthDayMetrics> {
  const anchor = parseDateKey(anchorDateKey);
  const nowIso = new Date().toISOString();
  const samplePattern = [
    {activeCalories: 465, steps: 8420, weightKg: 71.8, restingHeartRate: 61, sleepHours: 7.4},
    {activeCalories: 590, steps: 10940, weightKg: 71.6, restingHeartRate: 59, sleepHours: 7.8},
    {activeCalories: 380, steps: 6750, weightKg: 71.7, restingHeartRate: 62, sleepHours: 6.9},
    {activeCalories: 645, steps: 12180, weightKg: 71.4, restingHeartRate: 58, sleepHours: 8.1},
    {activeCalories: 510, steps: 9320, weightKg: 71.3, restingHeartRate: 60, sleepHours: 7.5},
    {activeCalories: 425, steps: 7890, weightKg: 71.2, restingHeartRate: 59, sleepHours: 7.6},
    {activeCalories: 528, steps: 9640, weightKg: 71.1, restingHeartRate: 58, sleepHours: 7.9},
  ];

  const days: Record<string, HealthDayMetrics> = {};
  for (let i = 0; i < samplePattern.length; i++) {
    const d = new Date(anchor);
    d.setDate(anchor.getDate() - (samplePattern.length - 1 - i));
    const key = toDateKey(d);
    days[key] = {
      date: key,
      ...samplePattern[i],
      source: 'sample',
      lastSyncedAt: nowIso,
    };
  }
  return days;
}

export function buildDiaryCSV(
  foodEntries: FoodEntry[],
  waterEntries: WaterEntry[],
  healthMetrics: Record<string, HealthDayMetrics>,
): string {
  const header = [
    'Date',
    'Category',
    'Item',
    'Serving',
    'Calories (kcal)',
    'Protein (g)',
    'Carbs (g)',
    'Fat (g)',
    'Water (ml)',
    'Active Energy (kcal)',
    'Steps',
  ].join(',');

  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows: string[] = [header];
  for (const entry of foodEntries) {
    const h = healthMetrics[entry.date];
    rows.push(
      [
        entry.date,
        entry.mealType,
        entry.name,
        entry.servingLabel,
        entry.calories,
        entry.protein,
        entry.carbs,
        entry.fat,
        '',
        h?.activeCalories ?? '',
        h?.steps ?? '',
      ]
        .map(escapeCsv)
        .join(','),
    );
  }

  for (const w of waterEntries) {
    rows.push(
      [w.date, 'hydration', w.label, `${w.amountMl} ml`, '', '', '', '', w.amountMl, '', '']
        .map(escapeCsv)
        .join(','),
    );
  }

  return rows.join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], {type: mimeType});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function serializeBackup(state: NourishState): string {
  return JSON.stringify(state, null, 2);
}
