"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import {XIcon} from "lucide-react";
import * as React from "react";
import {cn} from "./utils.ts";


function Dialog({
	...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
	return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}


function DialogTrigger({
	...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
	return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}


function DialogPortal({
	...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
	return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}


function DialogClose({
	...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
	return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}


const DialogOverlay = React.forwardRef<React.ElementRef<typeof DialogPrimitive.Overlay>, React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>>(({
	className, ...props
}, ref) => (<DialogPrimitive.Overlay
	data-slot="dialog-overlay"
	ref={ref}
	className={cn("bg-black/55 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50", className,)}
	{...props}
/>));

DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = React.forwardRef<React.ElementRef<typeof DialogPrimitive.Content>, React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>>(({
	className, children, ...props
}, ref) => (<DialogPortal data-slot="dialog-portal">
	<DialogOverlay/>
	<DialogPrimitive.Content
		data-slot="dialog-content"
		ref={ref}
		className={cn("bg-popover/96 text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-2xl border border-border/70 p-6 shadow-2xl shadow-black/30 backdrop-blur-md duration-200 sm:max-w-lg", className,)}
		{...props}
	>
		{children}
		<DialogClose
			className="absolute top-4 right-4 rounded-lg border border-border/60 bg-background/72 p-1 opacity-80 ring-offset-background transition-[opacity,background-color,color] hover:bg-accent hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-secondary">
			<XIcon/>
			<span className="sr-only">Close</span>
		</DialogClose>
	</DialogPrimitive.Content>
</DialogPortal>));

DialogContent.displayName = DialogPrimitive.Content.displayName;


function DialogHeader({className, ...props}: React.ComponentProps<"div">) {
	return (<div
		data-slot="dialog-header"
		className={cn("flex flex-col gap-2 text-center sm:text-left", className)}
		{...props}
	/>);
}


function DialogFooter({className, ...props}: React.ComponentProps<"div">) {
	return (<div
		data-slot="dialog-footer"
		className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className,)}
		{...props}
	/>);
}


const DialogTitle = React.forwardRef<React.ElementRef<typeof DialogPrimitive.Title>, React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>>(({
	className, ...props
}, ref) => (<DialogPrimitive.Title
	data-slot="dialog-title"
	ref={ref}
	className={cn("text-lg leading-none font-semibold", className)}
	{...props}
/>));

DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<React.ElementRef<typeof DialogPrimitive.Description>, React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>>(({
	className, ...props
}, ref) => (<DialogPrimitive.Description
	data-slot="dialog-description"
	ref={ref}
	className={cn("text-muted-foreground text-sm", className)}
	{...props}
/>));

DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
	Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger,
};
