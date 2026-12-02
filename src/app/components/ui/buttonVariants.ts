import {cva,} from "class-variance-authority";


export const buttonVariants = cva("focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive inline-flex shrink-0 items-center justify-center gap-2 rounded-[0.7rem] text-sm font-semibold whitespace-nowrap transition-[background-color,border-color,color,box-shadow,transform,opacity] outline-none focus-visible:ring-[3px] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4", {
	variants: {
		variant: {
			default: "text-primary-foreground bg-gradient-to-r from-violet-600 to-indigo-600 shadow-[0_8px_24px_-18px_rgb(124_58_237_/_55%)] hover:from-violet-500 hover:to-indigo-500",
			destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/70",
			outline: "text-foreground hover:text-foreground border border-black/[0.08] bg-white hover:bg-slate-50 dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-slate-200 dark:hover:bg-white/[0.08]",
			secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/85",
			ghost: "hover:bg-accent/78 hover:text-accent-foreground dark:hover:bg-accent/50",
			link: "text-primary underline-offset-4 hover:underline",
		}, size: {
			default: "h-10 px-4 py-2 has-[>svg]:px-3",
			sm: "h-8 gap-1.5 px-3 has-[>svg]:px-2.5",
			lg: "h-11 px-6 has-[>svg]:px-4",
			icon: "size-9",
		},
	}, defaultVariants: {
		variant: "default", size: "default",
	},
});
