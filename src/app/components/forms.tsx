import type {ReactNode} from "react";


export function Field({
	label,
	help,
	children,
}: {
	label: string;
	help?: string;
	children: ReactNode;
}) {
	return (
		<label className="block min-w-0 space-y-2">
			<span className="block text-xs font-semibold tracking-[0.18em] text-[#7878a0] uppercase dark:text-[#8b8ba8]">
				{label}
			</span>
			{children}
			{help ? (
				<span className="block text-xs leading-5 text-[#7878a0] dark:text-[#8b8ba8]">
					{help}
				</span>
			) : null}
		</label>
	);
}

export function TextArea({
	value,
	onChange,
	rows = 4,
}: {
	value: string;
	onChange: (value: string) => void;
	rows?: number;
}) {
	return (
		<textarea
			rows={rows}
			value={value}
			onChange={(event) => onChange(event.target.value)}
			className="w-full min-w-0 rounded-lg border border-black/[0.08] bg-white px-3 py-2.5 text-sm text-[#1a1a2e] transition-[border-color,box-shadow] focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15 focus:outline-none dark:border-white/[0.1] dark:bg-[#1a1a28] dark:text-[#e8e8f2]"
		/>
	);
}
