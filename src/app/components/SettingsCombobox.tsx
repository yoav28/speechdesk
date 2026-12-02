import {Check, ChevronDown} from "lucide-react";
import {useEffect, useMemo, useRef, useState} from "react";
import {DropdownSearchField} from "./DropdownSearchField";


export type SettingsComboboxOption = {
	value: string;
	label: string;
	description?: string;
	disabled?: boolean;
	searchText?: string;
};

type SettingsComboboxProps = {
	value: string;
	onChange: (value: string) => void;
	options: SettingsComboboxOption[];
	placeholder?: string;
	disabled?: boolean;
	ariaLabel?: string;
	searchable?: boolean;
	searchPlaceholder?: string;
};

export function SettingsCombobox({
	value,
	onChange,
	options,
	placeholder = "Select an option",
	disabled = false,
	ariaLabel,
	searchable = false,
	searchPlaceholder = "Search",
}: SettingsComboboxProps) {
	const [open, setOpen] = useState(false);
	const [searchQuery, setSearchQuery] = useState("");
	const containerRef = useRef<HTMLDivElement | null>(null);
	const searchInputRef = useRef<HTMLInputElement | null>(null);

	const selectedOption = useMemo(() => {
		return options.find((option) => option.value === value) || null;
	}, [options, value]);

	const filteredOptions = useMemo(() => {
		const normalizedSearchQuery = searchQuery.trim().toLocaleLowerCase();

		if (!searchable || normalizedSearchQuery.length === 0) {
			return options;
		}

		return options.filter((option) => {
			return option.label.toLocaleLowerCase().includes(normalizedSearchQuery)
				|| option.description?.toLocaleLowerCase().includes(normalizedSearchQuery)
				|| option.searchText?.toLocaleLowerCase().includes(normalizedSearchQuery)
				|| option.value.toLocaleLowerCase().includes(normalizedSearchQuery);
		});
	}, [options, searchable, searchQuery]);

	useEffect(() => {
		if (!open) {
			return;
		}

		const handlePointerDown = (event: MouseEvent) => {
			if (!containerRef.current?.contains(event.target as Node)) {
				setOpen(false);
			}
		};

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setOpen(false);
			}
		};

		document.addEventListener("mousedown", handlePointerDown);
		window.addEventListener("keydown", handleKeyDown);

		return () => {
			document.removeEventListener("mousedown", handlePointerDown);
			window.removeEventListener("keydown", handleKeyDown);
		};
	}, [open]);

	useEffect(() => {
		if (!open) {
			setSearchQuery("");
			return;
		}

		if (!searchable) {
			return;
		}

		const frame = window.requestAnimationFrame(() => {
			searchInputRef.current?.focus();
		});

		return () => {
			window.cancelAnimationFrame(frame);
		};
	}, [open, searchable]);

	return (<div ref={containerRef} className="relative">
      <button
	      type="button"
	      aria-label={ariaLabel}
	      aria-expanded={open}
	      aria-haspopup="listbox"
	      disabled={disabled}
	      onClick={() => setOpen((current) => !current)}
	      className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${disabled ? "cursor-not-allowed border-black/8 bg-[#ececf3] text-[#a1a1bc] dark:border-white/8 dark:bg-[#1a1a28] dark:text-[#5a5a78]" : "border-black/10 bg-[#e0e0ef] text-[#4a4a6a] hover:bg-[#d8d8ec] focus:outline-none focus:ring-2 focus:ring-[#7c5cfc]/40 dark:border-white/8 dark:bg-[#1a1a28] dark:text-[#c8c8e0] dark:hover:bg-[#22223a]"}`}
      >
        <span className="min-w-0 truncate">{selectedOption?.label || placeholder}</span>
        <ChevronDown className={`size-4 shrink-0 text-[#7878a0] transition-transform dark:text-[#8b8ba8] ${open ? "rotate-180" : ""}`}/>
      </button>

		{open && !disabled && (<div className="absolute left-0 right-0 top-full z-20 mt-2 overflow-hidden rounded-xl border border-black/10 bg-[#ebebf8] shadow-[0_18px_48px_rgba(24,24,40,0.18)] dark:border-white/10 dark:bg-[#1f1f30] dark:shadow-[0_18px_48px_rgba(0,0,0,0.45)]">
			{searchable ? (
				<DropdownSearchField
					inputRef={searchInputRef}
					value={searchQuery}
					onChange={setSearchQuery}
					placeholder={searchPlaceholder}
				/>
			) : null}
          <div role="listbox" className="max-h-72 overflow-auto p-1.5">
            {filteredOptions.map((option) => {
	            const isSelected = option.value === value;

	            return (<button
		            key={option.value}
		            type="button"
		            role="option"
		            aria-selected={isSelected}
		            disabled={option.disabled}
		            onClick={() => {
			            if (option.disabled) {
				            return;
			            }

			            onChange(option.value);
			            setOpen(false);
		            }}
		            className={`flex w-full items-start justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${option.disabled ? "cursor-not-allowed text-[#a1a1bc] dark:text-[#5a5a78]" : isSelected ? "bg-[#7c5cfc]/10 text-[#7c5cfc]" : "text-[#4a4a6a] hover:bg-black/[0.04] dark:text-[#c8c8e0] dark:hover:bg-white/[0.05]"}`}
	            >
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{option.label}</span>
	                {option.description && <span className="mt-0.5 block text-xs text-[#7878a0] dark:text-[#8b8ba8]">{option.description}</span>}
                </span>
		            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-black/10 bg-white/80 dark:border-white/10 dark:bg-[#151524]">
		              {isSelected && <Check className="size-3.5 text-[#7c5cfc]"/>}
		            </span>
              </button>);
            })}
			{filteredOptions.length === 0 ? (
				<div className="px-3 py-2.5 text-sm text-[#7878a0] dark:text-[#8b8ba8]">
					No matching options.
				</div>
			) : null}
          </div>
        </div>)}
    </div>);
}
