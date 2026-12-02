import {type ReactNode} from "react";


const joinClasses = (...values: Array<string | false | null | undefined>) => {
	return values.filter(Boolean).join(" ");
};

export function SettingsPanel(props: {
	title?: string;
	description?: string;
	action?: ReactNode;
	children: ReactNode;
	className?: string;
}) {
	const {title, action, children, className} = props;

	return (<section
		className={joinClasses(
			"overflow-visible rounded-[20px] border border-black/8 bg-[#ebebf5]/90 dark:border-white/7 dark:bg-[#141422]/90",
			className,
		)}
	>
      {(title || action) && (<header className="flex flex-wrap items-start justify-between gap-3 border-b border-black/6 px-4 py-3 dark:border-white/6">
          <div>
            {title && <h3 className="text-sm font-medium text-[#1a1a2e] dark:text-[#e8e8f2]">{title}</h3>}
          </div>
          {action}
        </header>)}
      <div className="px-4">{children}</div>
    </section>);
}

export function SettingsRow({
	label, description, children, noBorder = false, align = "center",
}: {
	label: string;
	description?: string;
	children: ReactNode;
	noBorder?: boolean;
	align?: "center" | "start";
}) {
	return (<div
		className={joinClasses(
			"flex flex-col gap-3 py-4 sm:flex-row sm:justify-between sm:gap-6",
			align === "center" ? "sm:items-center" : "sm:items-start",
			!noBorder && "border-b border-black/6 dark:border-white/6",
		)}
	>
      <div className="min-w-0">
        <p className="text-sm text-[#1a1a2e] dark:text-[#e8e8f2]">{label}</p>
        {description && <p className="mt-1 text-xs text-[#7878a0] dark:text-[#8b8ba8]">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>);
}

export function SettingsSwitch({
	checked, onChange, ariaLabel, disabled = false,
}: {
	checked: boolean;
	onChange: (value: boolean) => void;
	ariaLabel: string;
	disabled?: boolean;
}) {
	return (<button
		type="button"
		role="switch"
		aria-checked={checked}
		aria-label={ariaLabel}
		disabled={disabled}
		onClick={() => onChange(!checked)}
		className={joinClasses(
			"relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors",
			disabled && "cursor-not-allowed opacity-50",
			checked ? "bg-[#7c5cfc]" : "bg-black/10 dark:bg-white/10",
		)}
	>
      <span
	      className={joinClasses(
		      "absolute top-0.5 size-4 rounded-full bg-white transition-transform",
		      checked ? "translate-x-[18px]" : "translate-x-0.5",
	      )}
      />
    </button>);
}

export function SettingsChoiceGroup({
	value, options, onChange,
}: {
	value: string;
	options: Array<{ value: string; label: string }>;
	onChange: (value: string) => void;
}) {
	return (<div className="inline-flex flex-wrap overflow-hidden rounded-lg border border-black/10 bg-[#e0e0ef] dark:border-white/8 dark:bg-[#1a1a28]">
      {options.map((option) => {
	      const isSelected = option.value === value;

	      return (<button
		      key={option.value}
		      type="button"
		      onClick={() => onChange(option.value)}
		      className={joinClasses(
			      "px-3 py-1.5 text-sm transition-colors",
			      isSelected ? "bg-[#7c5cfc] text-white" : "text-[#7878a0] hover:text-[#4a4a6a] dark:text-[#8b8ba8] dark:hover:text-[#c8c8e0]",
		      )}
	      >
            {option.label}
          </button>);
      })}
    </div>);
}

export function SettingsNote({
	children, tone = "default",
}: {
	children: ReactNode;
	tone?: "default" | "accent" | "danger";
}) {
	const toneClassName = tone === "accent"
		? "border-[#7c5cfc]/20 bg-[#7c5cfc]/10 text-[#43336f] dark:text-[#d9d2ff]"
		: tone === "danger"
			? "border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-200"
			: "border-black/8 bg-white/55 text-[#4a4a6a] dark:border-white/8 dark:bg-white/[0.03] dark:text-[#c8c8e0]";

	return <div className={joinClasses("rounded-2xl border px-4 py-3 text-sm", toneClassName)}>{children}</div>;
}

export function SettingsTextButton({
	children, onClick, tone = "default",
}: {
	children: ReactNode;
	onClick: () => void;
	tone?: "default" | "accent" | "danger";
}) {
	const toneClassName = tone === "accent"
		? "border-[#7c5cfc]/30 bg-[#7c5cfc]/15 text-[#7c5cfc]"
		: tone === "danger"
			? "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-300"
			: "border-black/10 bg-[#e0e0ef] text-[#4a4a6a] dark:border-white/8 dark:bg-[#1a1a28] dark:text-[#c8c8e0]";

	return (<button
		type="button"
		onClick={onClick}
		className={joinClasses(
			"rounded-lg border px-3 py-1.5 text-sm transition-opacity hover:opacity-85",
			toneClassName,
		)}
	>
      {children}
    </button>);
}
