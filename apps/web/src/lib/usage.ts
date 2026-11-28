const USAGE_KEY = 'jetschedule_usage';
export const DAILY_LIMIT = 10;

interface UsageData {
  date: string;
  count: number;
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function getUsageData(): UsageData {
  if (typeof window === 'undefined') return { date: todayStr(), count: 0 };
  try {
    const raw = localStorage.getItem(USAGE_KEY);
    if (raw) {
      const data: UsageData = JSON.parse(raw);
      if (data.date === todayStr()) return data;
    }
  } catch {
    // fall through
  }
  return { date: todayStr(), count: 0 };
}

function saveUsageData(data: UsageData) {
  localStorage.setItem(USAGE_KEY, JSON.stringify(data));
}

export function getUsageToday(): number {
  return getUsageData().count;
}

export function getRemainingGenerations(): number {
  return Math.max(0, DAILY_LIMIT - getUsageToday());
}

/** Returns false if limit reached */
export function incrementUsage(): boolean {
  const data = getUsageData();
  if (data.count >= DAILY_LIMIT) return false;
  data.count += 1;
  saveUsageData(data);
  return true;
}
