export type KeyMonthUsage = {
  sessionCount: number;
  sessionDurationMs: number;
};

export type KeyStat = {
  used: number;
  success: number;
  failures: number;
  sessionCount: number;
  sessionDurationMs: number;
  cooldownUntil: number;
  lastStatus?: number;
  lastUsedAt?: number;
  monthlyUsage: Record<string, KeyMonthUsage>;
};

export type Stats = Record<string, KeyStat>;

export type ManagedKeys = Record<string, string>;

export type ManagedKeyView = KeyStat & {
  name: string;
  source: "env" | "managed";
  currentMonthKey: string;
  currentMonthSessionCount: number;
  currentMonthSessionDurationMs: number;
  isOverMonthlyLimit: boolean;
};

export type SpeechmaticsTokenResponse = {
  key_value?: string;
};
