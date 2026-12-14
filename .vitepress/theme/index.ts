// https://vitepress.dev/guide/custom-theme

import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme-without-fonts";
import DocsHome from "./components/DocsHome.vue";
import PluginDirectory from "./components/PluginDirectory.vue";
import "./style.css";

export default {
	extends: DefaultTheme,
	enhanceApp({ app }) {
		app.component("DocsHome", DocsHome);
		app.component("PluginDirectory", PluginDirectory);
	},
} satisfies Theme;
