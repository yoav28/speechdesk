import {InkModeToggle} from "../shared-ui/components/InkModeToggle";


export const InkMode = ({inkMode, setInkMode}: { inkMode: boolean, setInkMode: (inkMode: boolean) => void }) => {
	return <InkModeToggle checked={inkMode} onChange={setInkMode}/>;
}
