import {startOfDay, startOfHour} from "date-fns";
import {SttProviderId} from "../../../stt/types";
import {UsageSession} from "../../../types";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * ONE_DAY_MS;

export type UsageHistoryEntry = {
	id: string;
	provider: SttProviderId;
	durationMs: number;
	endedAt: number;
	sessionCount: number;
	displayStartedAt: number;
	granularity: "session" | "hour" | "day";
};

export const buildUsageHistoryEntries = (sessions: UsageSession[], now: number): UsageHistoryEntry[] => {
	const entries: UsageHistoryEntry[] = [];
	const buckets = new Map<string, UsageHistoryEntry>();

	for (const session of sessions) {
		const ageMs = now - session.endedAt;
		if (ageMs <= ONE_DAY_MS) {
			entries.push({
				id: session.id,
				provider: session.provider,
				durationMs: session.durationMs,
				endedAt: session.endedAt,
				sessionCount: 1,
				displayStartedAt: session.startedAt,
				granularity: "session",
			});
			continue;
		}

		const granularity = ageMs <= SEVEN_DAYS_MS ? "hour" : "day";
		const displayStartedAt = granularity === "hour"
			? startOfHour(session.startedAt).getTime()
			: startOfDay(session.startedAt).getTime();
		const bucketKey = `${granularity}:${session.provider}:${displayStartedAt}`;
		const existingEntry = buckets.get(bucketKey);

		if (!existingEntry) {
			buckets.set(bucketKey, {
				id: bucketKey,
				provider: session.provider,
				durationMs: session.durationMs,
				endedAt: session.endedAt,
				sessionCount: 1,
				displayStartedAt,
				granularity,
			});
			continue;
		}

		existingEntry.durationMs += session.durationMs;
		existingEntry.sessionCount += 1;
		existingEntry.endedAt = Math.max(existingEntry.endedAt, session.endedAt);
	}

	return [...entries, ...buckets.values()].sort((left, right) => right.endedAt - left.endedAt);
};
