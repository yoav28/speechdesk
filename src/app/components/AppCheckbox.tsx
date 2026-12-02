import {Check} from "lucide-react";


type AppCheckboxProps = {
	checked: boolean;
	onChange?: (checked: boolean) => void;
	disabled?: boolean;
	readOnly?: boolean;
	id?: string;
	ariaLabel?: string;
};

export function AppCheckbox({
	checked, onChange, disabled = false, readOnly = false, id, ariaLabel,
}: AppCheckboxProps) {
	return (<label className={`inline-flex items-center ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}>
      <input
	      id={id}
	      type="checkbox"
	      checked={checked}
	      readOnly={readOnly}
	      disabled={disabled}
	      aria-label={ariaLabel}
	      onChange={(event) => onChange?.(event.target.checked)}
	      className="peer sr-only"
      />
      <span
	      className={`flex size-5 items-center justify-center rounded-md border transition-colors ${disabled ? "border-app-border-strong bg-app-panel-muted text-app-text-dim" : checked ? "border-indigo-500 bg-indigo-500 text-white" : "border-app-border-strong bg-app-panel text-transparent hover:border-app-text-muted"}`}
      >
        <Check className="size-3.5"/>
      </span>
    </label>);
}
