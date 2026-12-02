import {defineConfig} from "vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";


const host = process.env.TAURI_DEV_HOST;
const baseSources = ["'self'", "ipc:", "http://ipc.localhost"];
const styleSources = ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"];
const fontSources = ["'self'", "data:", "https://fonts.gstatic.com"];

const productionCsp = [
	`default-src ${baseSources.join(" ")}`,
	"script-src 'self'",
	`connect-src ${[...baseSources, "wss://*.speechmatics.com"].join(" ")}`,
	"img-src 'self' data: blob:",
	`style-src ${styleSources.join(" ")}`,
	`font-src ${fontSources.join(" ")}`,
	"object-src 'none'",
	"base-uri 'self'",
	"form-action 'self'",
	"frame-ancestors 'none'",
].join("; ");

const developmentConnectSources = [
	...baseSources, "ws://localhost:*", "ws://127.0.0.1:*", "wss://*.speechmatics.com",
];

if (host) {
	developmentConnectSources.push(`ws://${host}:*`, `wss://${host}:*`);
}

const developmentCsp = [
	`default-src ${baseSources.join(" ")}`,
	"script-src 'self' 'unsafe-inline'",
	`connect-src ${Array.from(new Set(developmentConnectSources)).join(" ")}`,
	"img-src 'self' data: blob:",
	`style-src ${styleSources.join(" ")}`,
	`font-src ${fontSources.join(" ")}`,
	"object-src 'none'",
	"base-uri 'self'",
	"form-action 'self'",
	"frame-ancestors 'none'",
].join("; ");

// https://vitejs.dev/config/
export default defineConfig(async () => ({
	plugins: [react(), tailwindcss()], clearScreen: false, server: {
		port: 10857, strictPort: true, host: host || false, hmr: host ? {
			protocol: "ws", host, port: 1421,
		} : undefined, watch: {
			ignored: ["**/src-tauri/**"],
		},
		headers: {
			"Content-Security-Policy": developmentCsp,
		},
	},
	preview: {
		headers: {
			"Content-Security-Policy": productionCsp,
		},
	},
}));
