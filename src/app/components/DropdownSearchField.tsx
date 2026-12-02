import type {Ref} from "react";


export function DropdownSearchField({
	value,
	onChange,
	placeholder,
	inputRef,
}: {
	value: string;
	onChange: (value: string) => void;
	placeholder: string;
	inputRef?: Ref<HTMLInputElement>;
}) {
	return (
		<div className="border-b border-black/6 p-1.5 dark:border-white/6">
			<input
				ref={inputRef}
				type="text"
				value={value}
				onChange={(event) => onChange(event.target.value)}
				placeholder={placeholder}
				className="w-full bg-transparent px-1.5 pb-1 text-sm text-[#4a4a6a] outline-none placeholder:text-[#8e8ead] focus:outline-none dark:text-[#c8c8e0] dark:placeholder:text-[#6f6f93]"
			/>
		</div>
	);
}
