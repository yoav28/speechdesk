type ToggleSwitchProps = {
	checked: boolean; onChange: (checked: boolean) => void; ariaLabel: string;
};

export default function ToggleSwitch({checked, onChange, ariaLabel}: ToggleSwitchProps) {
	return (<label className="workspace-switch">
      <input
	      type="checkbox"
	      checked={checked}
	      onChange={(event) => onChange(event.target.checked)}
	      aria-label={ariaLabel}
      />
      <span className="workspace-switch-track">
        <span className="workspace-switch-thumb"/>
      </span>
    </label>);
}
