import {format} from "date-fns";
import {SttProviderId} from "../../../stt/types";
import {UsageSession, UsageSummary} from "../../../types";
import {getProviderDisplayName} from "../../../stt/providerDisplay";
import {buildUsageHistoryEntries, UsageHistoryEntry} from "./usageHistoryPresentation.ts";

type UsageSectionProps = {
	usageSessions: UsageSession[]; usageSummary: UsageSummary;
};

const SUMMARY_MINUTES_FORMATTER = new Intl.NumberFormat(undefined, {
	maximumFractionDigits: 1, minimumFractionDigits: 0,
});

export function UsageSection({
	usageSessions, usageSummary,
}: UsageSectionProps) {
	const now = Date.now();
	const usageHistoryEntries = buildUsageHistoryEntries(usageSessions, now);

	return (<div className="space-y-3">
      <section className="overflow-hidden rounded-[18px] border border-black/8 bg-[#ebebf5]/90 dark:border-white/7 dark:bg-[#141422]/90">
        <div className="grid gap-px bg-black/8 dark:bg-white/7 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryStat label="Total Time" value={formatDuration(usageSummary.totalDurationMs)}/>
          <SummaryStat label="Total Sessions" value={String(usageSummary.totalSessionCount)}/>
          <SummaryStat label="Cloud" value={formatDuration(usageSummary.speechmaticsDurationMs)}/>
          <SummaryStat label="Local" value={formatDuration(usageSummary.systemDurationMs)}/>
        </div>
      </section>

      <section className="overflow-hidden rounded-[18px] border border-black/8 bg-[#ebebf5]/90 dark:border-white/7 dark:bg-[#141422]/90">
        <div className="border-b border-black/6 px-4 py-3 dark:border-white/5">
          <h4 className="text-sm font-medium text-[#1a1a2e] dark:text-[#e8e8f2]">Session History</h4>
        </div>

        {usageSessions.length === 0 ? (<div className="px-4 py-7 text-center">
            <p className="text-sm font-medium text-[#1a1a2e] dark:text-[#e8e8f2]">No usage recorded yet</p>
            <p className="mt-1 text-xs text-[#7878a0] dark:text-[#8b8ba8]">Completed speech-to-text sessions will appear here after you stop or pause recording.</p>
          </div>) : (<ul className="divide-y divide-black/6 dark:divide-white/5">
            {usageHistoryEntries.map((entry) => (<li key={entry.id} className="px-4 py-2.5">
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                  <div className="space-y-0.5">
                    <p className="text-[13px] font-medium leading-5 text-[#1a1a2e] dark:text-[#e8e8f2]">{getUsageEntryTitle(entry)}</p>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[#7878a0] dark:text-[#8b8ba8]">
                      <span>{getUsageProviderLabel(entry.provider)}</span>
                      {entry.granularity !== "session" && <span>{formatSessionCount(entry.sessionCount)}</span>}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[13px] font-medium leading-5 text-[#1a1a2e] dark:text-[#e8e8f2]">{formatDuration(entry.durationMs)}</p>
                    {entry.granularity === "session" && (
	                    <p className="mt-0.5 text-[11px] text-[#7878a0] dark:text-[#8b8ba8]">{getUsageEntryDetail(entry)}</p>
                    )}
                  </div>
                </div>
              </li>))}
          </ul>)}
      </section>
    </div>);
}

function SummaryStat({label, value}: { label: string; value: string }) {
	return (<div className="bg-[#ebebf5]/90 px-3 py-2.5 dark:bg-[#141422]/90">
      <p className="text-[11px] font-medium tracking-wide text-[#7878a0] uppercase dark:text-[#8b8ba8]">{label}</p>
      <p className="mt-1 text-lg font-semibold text-[#1a1a2e] dark:text-[#e8e8f2]">{value}</p>
    </div>);
}

const getUsageProviderLabel = (provider: SttProviderId): string => {
	return getProviderDisplayName(provider);
};

const getUsageEntryTitle = (entry: UsageHistoryEntry): string => {
	if (entry.granularity === "day") {
		return format(new Date(entry.displayStartedAt), "MMM d, yyyy");
	}

	if (entry.granularity === "hour") {
		return format(new Date(entry.displayStartedAt), "MMM d, yyyy 'at' h a");
	}

	return format(new Date(entry.displayStartedAt), "MMM d, yyyy 'at' h:mm a");
};

const getUsageEntryDetail = (entry: UsageHistoryEntry): string => {
	if (entry.granularity === "day") {
		return "Grouped by day";
	}

	if (entry.granularity === "hour") {
		return "Grouped by hour";
	}

	return format(new Date(entry.endedAt), "h:mm a");
};

const formatSessionCount = (sessionCount: number): string => {
	return `${sessionCount} session${sessionCount === 1 ? "" : "s"}`;
};

const formatDuration = (durationMs: number): string => {
	if (durationMs < 60_000) {
		const roundedSeconds = Math.max(1, Math.round(durationMs / 1000));
		return `${roundedSeconds} sec`;
	}

	return `${SUMMARY_MINUTES_FORMATTER.format(durationMs / 60_000)} min`;
};
