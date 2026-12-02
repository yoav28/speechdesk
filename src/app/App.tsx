import {RouterProvider} from "react-router";
import {TranscriptionProvider} from "./context/TranscriptionContext";
import {router} from "./routes";


export default function App() {
	return <TranscriptionProvider><RouterProvider router={router}/></TranscriptionProvider>;
}
