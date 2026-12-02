import type { KeyMonthUsage, KeyStat, Stats } from "./types";

export const MONTHLY_USAGE_LIMIT_MS = 300 * 60_000;

export const emptyMonthUsage = (): KeyMonthUsage => ({
  sessionCount: 0,
  sessionDurationMs: 0,
});

export const emptyStat = (): KeyStat => ({
  used: 0,
  success: 0,
  failures: 0,
  sessionCount: 0,
  sessionDurationMs: 0,
  cooldownUntil: 0,
  monthlyUsage: {},
});

export const getUtcMonthKey = (timestamp: number): string => {
  const date = new Date(timestamp);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
};

export const getCurrentMonthUsage = (
  stat: KeyStat,
  now = Date.now(),
): { currentMonthKey: string; currentMonthSessionCount: number; currentMonthSessionDurationMs: number } => {
  const currentMonthKey = getUtcMonthKey(now);
  const monthUsage = normalizeMonthUsage(stat.monthlyUsage[currentMonthKey]);

  return {
    currentMonthKey,
    currentMonthSessionCount: monthUsage.sessionCount,
    currentMonthSessionDurationMs: monthUsage.sessionDurationMs,
  };
};

export const isOverMonthlyUsageLimit = (stat: KeyStat, now = Date.now()): boolean => {
  return getCurrentMonthUsage(stat, now).currentMonthSessionDurationMs >= MONTHLY_USAGE_LIMIT_MS;
};

export const normalizeKeyStat = (value: unknown): KeyStat => {
  const record = asRecord(value);

  return {
    used: normalizeWholeNumber(record.used),
    success: normalizeWholeNumber(record.success),
    failures: normalizeWholeNumber(record.failures),
    sessionCount: normalizeWholeNumber(record.sessionCount),
    sessionDurationMs: normalizeWholeNumber(record.sessionDurationMs),
    cooldownUntil: normalizeWholeNumber(record.cooldownUntil),
    lastStatus: normalizeOptionalWholeNumber(record.lastStatus),
    lastUsedAt: normalizeOptionalWholeNumber(record.lastUsedAt),
    monthlyUsage: normalizeMonthlyUsage(record.monthlyUsage),
  };
};

export const normalizeStats = (value: unknown): Stats => {
  const record = asRecord(value);
  const normalized: Stats = {};

  for (const [keyName, stat] of Object.entries(record)) {
    normalized[keyName] = normalizeKeyStat(stat);
  }

  return normalized;
};

export const rankKeyNamesByUsage = (
  keyNames: string[],
  stats: Stats,
  now = Date.now(),
): string[] => {
  const availableUnderLimit: string[] = [];
  const availableOverLimit: string[] = [];
  const coolingUnderLimit: string[] = [];
  const coolingOverLimit: string[] = [];

  for (const keyName of keyNames) {
    const stat = stats[keyName] ?? emptyStat();
    const isCooling = stat.cooldownUntil > now;
    const isOverLimit = isOverMonthlyUsageLimit(stat, now);

    if (isCooling) {
      if (isOverLimit) {
        coolingOverLimit.push(keyName);
      } else {
        coolingUnderLimit.push(keyName);
      }
      continue;
    }

    if (isOverLimit) {
      availableOverLimit.push(keyName);
    } else {
      availableUnderLimit.push(keyName);
    }
  }

  availableUnderLimit.sort((left, right) => compareByMonthlyUsage(stats, left, right, now));
  availableOverLimit.sort((left, right) => compareByMonthlyUsage(stats, left, right, now));
  coolingUnderLimit.sort((left, right) => compareCoolingKeys(stats, left, right, now));
  coolingOverLimit.sort((left, right) => compareCoolingKeys(stats, left, right, now));

  return [...availableUnderLimit, ...availableOverLimit, ...coolingUnderLimit, ...coolingOverLimit];
};

const compareByMonthlyUsage = (stats: Stats, left: string, right: string, now: number): number => {
  const leftUsage = getCurrentMonthUsage(stats[left] ?? emptyStat(), now).currentMonthSessionDurationMs;
  const rightUsage = getCurrentMonthUsage(stats[right] ?? emptyStat(), now).currentMonthSessionDurationMs;
  const usageDifference = leftUsage - rightUsage;

  if (usageDifference !== 0) {
    return usageDifference;
  }

  return left.localeCompare(right);
};

const compareCoolingKeys = (stats: Stats, left: string, right: string, now: number): number => {
  const cooldownDifference = (stats[left]?.cooldownUntil ?? 0) - (stats[right]?.cooldownUntil ?? 0);
  return cooldownDifference || compareByMonthlyUsage(stats, left, right, now);
};

const normalizeMonthUsage = (value: unknown): KeyMonthUsage => {
  const record = asRecord(value);

  return {
    sessionCount: normalizeWholeNumber(record.sessionCount),
    sessionDurationMs: normalizeWholeNumber(record.sessionDurationMs),
  };
};

const normalizeMonthlyUsage = (value: unknown): Record<string, KeyMonthUsage> => {
  const record = asRecord(value);
  const normalized: Record<string, KeyMonthUsage> = {};

  for (const [monthKey, monthUsage] of Object.entries(record)) {
    if (!/^\d{4}-\d{2}$/.test(monthKey)) {
      continue;
    }

    normalized[monthKey] = normalizeMonthUsage(monthUsage);
  }

  return normalized;
};

const normalizeWholeNumber = (value: unknown): number => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.round(value));
};

const normalizeOptionalWholeNumber = (value: unknown): number | undefined => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return undefined;
  }

  const normalized = Math.round(value);
  return normalized > 0 ? normalized : undefined;
};

const asRecord = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return value as Record<string, unknown>;
};
