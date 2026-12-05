export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getLastNDays(count = 7, anchorKey?: string): Array<{
  key: string;
  dayShort: string;
  dayNum: number;
  isToday: boolean;
}> {
  const todayKey = getTodayKey();
  const anchor = anchorKey ? parseDateKey(anchorKey) : new Date();
  const today = parseDateKey(todayKey);
  const endDate = anchor > today ? anchor : today;

  const days: Array<{key: string; dayShort: string; dayNum: number; isToday: boolean}> = [];
  const weekdayFormatter = new Intl.DateTimeFormat('en-US', {weekday: 'narrow'});

  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(endDate);
    d.setDate(endDate.getDate() - i);
    const key = toDateKey(d);
    days.push({
      key,
      dayShort: weekdayFormatter.format(d),
      dayNum: d.getDate(),
      isToday: key === todayKey,
    });
  }
  return days;
}

export function formatReadableDate(dateKey: string): string {
  const todayKey = getTodayKey();
  const date = parseDateKey(dateKey);
  const formatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date);

  if (dateKey === todayKey) {
    return `Today · ${formatted}`;
  }
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (dateKey === toDateKey(yesterday)) {
    return `Yesterday · ${formatted}`;
  }
  return formatted;
}

export function formatShortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function formatWaterAmount(ml: number, unit: 'ml' | 'oz'): string {
  if (unit === 'oz') {
    const oz = Math.round((ml / 29.5735) * 10) / 10;
    return `${oz} fl oz`;
  }
  return `${Math.round(ml).toLocaleString()} ml`;
}

export function formatHourLabel(hour24: number): string {
  const normalized = ((hour24 % 24) + 24) % 24;
  const suffix = normalized >= 12 ? 'PM' : 'AM';
  const hour12 = normalized % 12 === 0 ? 12 : normalized % 12;
  return `${hour12}:00 ${suffix}`;
}
