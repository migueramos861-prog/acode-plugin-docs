import raw from "./plugins.json";

export type PluginCategory =
	| "AI"
	| "Language"
	| "Formatter"
	| "Theme"
	| "UI"
	| "Tools";

export interface Plugin {
	id: string;
	name: string;
	author: string;
	version: string;
	downloads: number;
	votesUp: number;
	votesDown: number;
	comments: number;
	license: string;
	repository: string;
	keywords: string[];
	supportedEditor: "all" | "cm";
	authorVerified: boolean;
	price: number;
	minVersionCode: number;
	created: string;
	updated: string;
	description: string;
	category: PluginCategory;
}

// Snapshot of https://acode.app/api/plugins (the registry has no CORS headers,
// so the catalog ships with the docs instead of fetching in the browser).
export const plugins = raw as Plugin[];

export const categories: PluginCategory[] = [
	"AI",
	"Language",
	"Formatter",
	"Theme",
	"UI",
	"Tools",
];

const newest = Math.max(
	...plugins.map((plugin) => Date.parse(plugin.created.replace(" ", "T"))),
);
const NEW_WINDOW = 120 * 24 * 60 * 60 * 1000;

export function isNew(plugin: Plugin) {
	return Date.parse(plugin.created.replace(" ", "T")) > newest - NEW_WINDOW;
}

export function formatCount(value: number) {
	return value >= 1000
		? `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`
		: String(value);
}

export function formatDate(value: string) {
	return new Date(value.replace(" ", "T")).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
}
