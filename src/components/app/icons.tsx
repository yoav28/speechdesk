type IconProps = {
	className?: string;
};

const baseProps = {
	viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const,
	"aria-hidden": true,
};


export function MicIcon({className}: IconProps) {
	return (<svg {...baseProps} className={className}>
      <path d="M12 19v3"/>
      <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
      <rect x="9" y="2" width="6" height="13" rx="3"/>
    </svg>);
}


export function HistoryIcon({className}: IconProps) {
	return (<svg {...baseProps} className={className}>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
      <path d="M3 3v5h5"/>
      <path d="M12 7v5l4 2"/>
    </svg>);
}


export function SettingsIcon({className}: IconProps) {
	return (<svg {...baseProps} className={className}>
      <path d="M12.22 2h-.44a2 2 0 0 0-1.94 1.5 2 2 0 0 1-2.77 1.2l-.39-.22a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73 2 2 0 0 1 0 3.18 2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.39-.22a2 2 0 0 1 2.77 1.2A2 2 0 0 0 11.78 22h.44a2 2 0 0 0 1.94-1.5 2 2 0 0 1 2.77-1.2l.39.22a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73 2 2 0 0 1 0-3.18 2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.39.22a2 2 0 0 1-2.77-1.2A2 2 0 0 0 12.22 2Z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>);
}


export function MinimizeIcon({className}: IconProps) {
	return (<svg {...baseProps} className={className}>
      <polyline points="4 14 10 14 10 20"/>
      <polyline points="20 10 14 10 14 4"/>
      <line x1="14" y1="10" x2="21" y2="3"/>
      <line x1="3" y1="21" x2="10" y2="14"/>
    </svg>);
}


export function SunIcon({className}: IconProps) {
	return (<svg {...baseProps} className={className}>
      <circle cx="12" cy="12" r="4"/>
      <path d="M12 2v2"/>
      <path d="M12 20v2"/>
      <path d="m4.93 4.93 1.41 1.41"/>
      <path d="m17.66 17.66 1.41 1.41"/>
      <path d="M2 12h2"/>
      <path d="M20 12h2"/>
      <path d="m6.34 17.66-1.41 1.41"/>
      <path d="m19.07 4.93-1.41 1.41"/>
    </svg>);
}


export function MoonIcon({className}: IconProps) {
	return (<svg {...baseProps} className={className}>
      <path d="M12 3a7 7 0 1 0 9 9 8.5 8.5 0 1 1-9-9Z"/>
    </svg>);
}


export function VolumeIcon({className}: IconProps) {
	return (<svg {...baseProps} className={className}>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
    </svg>);
}


export function BoltIcon({className}: IconProps) {
	return (<svg {...baseProps} className={className}>
      <path d="M13 2 4 14h7l-1 8 9-12h-7z"/>
    </svg>);
}


export function GlobeIcon({className}: IconProps) {
	return (<svg {...baseProps} className={className}>
      <circle cx="12" cy="12" r="10"/>
      <path d="M2 12h20"/>
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z"/>
    </svg>);
}


export function ChevronDownIcon({className}: IconProps) {
	return (<svg {...baseProps} className={className}>
      <polyline points="6 9 12 15 18 9"/>
    </svg>);
}


export function CopyIcon({className}: IconProps) {
	return (<svg {...baseProps} className={className}>
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
    </svg>);
}


export function TrashIcon({className}: IconProps) {
	return (<svg {...baseProps} className={className}>
      <path d="M3 6h18"/>
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/>
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
      <path d="M10 11v6"/>
      <path d="M14 11v6"/>
    </svg>);
}


export function DownloadIcon({className}: IconProps) {
	return (<svg {...baseProps} className={className}>
      <path d="M12 3v12"/>
      <path d="m7 10 5 5 5-5"/>
      <path d="M21 21H3"/>
    </svg>);
}


export function SquareStopIcon({className}: IconProps) {
	return (<svg {...baseProps} className={className}>
      <rect x="7" y="7" width="10" height="10" rx="2"/>
    </svg>);
}
