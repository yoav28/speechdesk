import type {LucideIcon} from "lucide-react";
import type {ReactNode} from "react";


export function SettingsSection(props: {
	title: string;
	description: string;
	icon: LucideIcon;
	gradient: string;
	children: ReactNode;
}) {
	const {
		title,
		icon: Icon,
		gradient,
		children,
	} = props;

	return (
		<section className="overflow-visible rounded-[20px] border border-black/8 bg-[#ebebf5]/90 dark:border-white/7 dark:bg-[#141422]/90">
			<header className="flex items-start gap-3 border-b border-black/6 px-4 py-3 dark:border-white/6">
				<div className={`flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} text-white shadow-[0_12px_28px_-16px_rgba(79,70,229,0.7)]`}>
					<Icon className="size-4" />
				</div>
				<div>
					<h3 className="text-sm font-medium text-[#1a1a2e] dark:text-[#e8e8f2]">
						{title}
					</h3>
				</div>
			</header>
			<div className="px-4 py-4">{children}</div>
		</section>
	);
}
