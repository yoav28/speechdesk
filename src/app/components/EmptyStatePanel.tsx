import {type LucideIcon} from "lucide-react";
import {type ReactNode} from "react";


type EmptyStatePanelProps = {
	icon: LucideIcon;
	title: string;
	description: string;
	action?: ReactNode;
};

export function EmptyStatePanel({icon: Icon, title, description, action}: EmptyStatePanelProps) {
	return (<div className="rounded-2xl border border-dashed border-zinc-200 bg-white px-6 py-8 dark:border-app-border-strong dark:bg-app-panel-alt">
      <div className="mx-auto flex max-w-md flex-col items-center text-center">
        <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-zinc-100 dark:bg-app-panel-muted">
          <Icon className="size-5 text-zinc-500 dark:text-app-text-muted"/>
        </div>
        <h3 className="text-base font-semibold text-zinc-900 dark:text-app-text-primary">{title}</h3>
        <p className="mt-2 text-sm text-zinc-600 dark:text-app-text-muted">{description}</p>
	      {action && <div className="mt-5">{action}</div>}
      </div>
    </div>);
}
