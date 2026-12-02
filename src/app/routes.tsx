import {createBrowserRouter} from "react-router";
import {Home} from "./components/Home";
import {Root} from "./components/Root";


const loadHistoryRoute = async () => ({
	Component: (await import("./components/History")).History,
});

const loadProfilesRoute = async () => ({
	Component: (await import("./components/Profiles")).Profiles,
});

const loadReplacementRulesRoute = async () => ({
	Component: (await import("./components/ReplacementRules")).ReplacementRules,
});

const loadSettingsRoute = async () => ({
	Component: (await import("./components/Settings")).Settings,
});


export const router = createBrowserRouter([{
	path: "/", Component: Root, children: [{index: true, Component: Home}, {path: "history", lazy: loadHistoryRoute}, {
		path: "profiles", lazy: loadProfilesRoute
	}, {
		path: "replacement-rules", lazy: loadReplacementRulesRoute
	}, {path: "settings", lazy: loadSettingsRoute},],
},]);
