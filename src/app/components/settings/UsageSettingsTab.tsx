import {useUsageState} from "../../context/TranscriptionContext";
import {UsageSection} from "./UsageSection";


export function UsageSettingsTab() {
	const {usageSessions, usageSummary} = useUsageState();

	return <UsageSection usageSessions={usageSessions} usageSummary={usageSummary}/>;
}
