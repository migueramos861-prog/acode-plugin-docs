<script setup lang="ts">
// biome-ignore-all lint/correctness/noUnusedVariables: bindings are used in the template
// biome-ignore-all lint/correctness/noUnusedImports: bindings are used in the template
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { type PluginCategory, plugins } from "../data/plugins";
import PluginFilterPanel from "./PluginFilterPanel.vue";
import PluginRow from "./PluginRow.vue";

type SortMode = "installed" | "trending" | "newest";
type EditorFilter = "any" | "cm" | "universal";
type PriceFilter = "any" | "free" | "paid";

const searchField = ref<HTMLInputElement | null>(null);
const filtersOpen = ref(false);
const query = ref("");
const sort = ref<SortMode>("installed");
const category = ref<PluginCategory | "All">("All");
const editor = ref<EditorFilter>("any");
const price = ref<PriceFilter>("any");
const verifiedOnly = ref(false);

const sortOptions: { id: SortMode; label: string }[] = [
	{ id: "installed", label: "Most installed" },
	{ id: "trending", label: "Trending" },
	{ id: "newest", label: "Newest" },
];

const totalDownloads = computed(() =>
	plugins.reduce((sum, plugin) => sum + plugin.downloads, 0),
);

const verifiedAuthors = computed(
	() =>
		new Set(
			plugins
				.filter((plugin) => plugin.authorVerified)
				.map((plugin) => plugin.author),
		).size,
);

const maxDownloads = computed(() =>
	Math.max(...plugins.map((plugin) => plugin.downloads)),
);

const snapshotDate = computed(() => {
	const latest = plugins.reduce(
		(value, plugin) => (plugin.updated > value ? plugin.updated : value),
		"",
	);
	return new Date(latest.replace(" ", "T")).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
});

const parsedQuery = computed(() => {
	let text = "";
	let version = "";
	let author = "";
	let cat = "";
	for (const token of query.value.trim().toLowerCase().split(/\s+/)) {
		if (!token) continue;
		if (token.startsWith("v:")) version = token.slice(2);
		else if (token.startsWith("a:")) author = token.slice(2);
		else if (token.startsWith("cat:")) cat = token.slice(4);
		else text += ` ${token}`;
	}
	return {
		words: text.trim().split(/\s+/).filter(Boolean),
		version,
		author,
		cat,
	};
});

const filtered = computed(() => {
	const { words, version, author, cat } = parsedQuery.value;
	return plugins.filter((plugin) => {
		if (category.value !== "All" && plugin.category !== category.value) {
			return false;
		}
		if (cat && plugin.category.toLowerCase() !== cat) return false;
		if (editor.value === "cm" && plugin.supportedEditor !== "cm") return false;
		if (editor.value === "universal" && plugin.supportedEditor !== "all") {
			return false;
		}
		if (price.value === "free" && plugin.price > 0) return false;
		if (price.value === "paid" && plugin.price === 0) return false;
		if (verifiedOnly.value && !plugin.authorVerified) return false;
		if (version && !plugin.version.includes(version)) return false;
		if (author && !plugin.author.toLowerCase().includes(author)) return false;
		if (!words.length) return true;
		const haystack = [
			plugin.name,
			plugin.id,
			plugin.description,
			plugin.author,
			plugin.category,
			...plugin.keywords,
		]
			.join(" ")
			.toLowerCase();
		return words.every((word) => haystack.includes(word));
	});
});

function trendingScore(downloads: number, created: string) {
	const months = Math.max(
		1,
		(Date.now() - Date.parse(created.replace(" ", "T"))) /
			(30 * 24 * 60 * 60 * 1000),
	);
	return downloads / months;
}

const sorted = computed(() => {
	const list = [...filtered.value];
	if (sort.value === "trending") {
		list.sort(
			(a, b) =>
				trendingScore(b.downloads, b.created) -
				trendingScore(a.downloads, a.created),
		);
	} else if (sort.value === "newest") {
		list.sort((a, b) => b.created.localeCompare(a.created));
	} else {
		list.sort((a, b) => b.downloads - a.downloads);
	}
	return list;
});

const activeFilters = computed(
	() =>
		[
			category.value !== "All",
			editor.value !== "any",
			price.value !== "any",
			verifiedOnly.value,
			query.value.trim() !== "",
		].filter(Boolean).length,
);

function resetFilters() {
	category.value = "All";
	editor.value = "any";
	price.value = "any";
	verifiedOnly.value = false;
	query.value = "";
}

function onKeydown(event: KeyboardEvent) {
	const target = event.target as HTMLElement | null;
	const typing =
		target?.tagName === "INPUT" ||
		target?.tagName === "TEXTAREA" ||
		target?.isContentEditable;
	if (event.key === "/" && !typing) {
		event.preventDefault();
		searchField.value?.focus();
	}
}

onMounted(() => window.addEventListener("keydown", onKeydown));
onBeforeUnmount(() => window.removeEventListener("keydown", onKeydown));

const matrix = Array.from({ length: 60 }, (_, index) => {
	const lines = [
		"const editor = acode.require('editor');",
		"plugin.init(ctx) {",
		"  ctx.addCommand('run', run);",
		"  return { destroy() {} };",
		"}",
		"acode.installPlugin('acode.plugin.python');",
		"cm.commands.addCommand({ name: 'format' });",
		"await fs.writeFile(path, buffer);",
		"acode.setPluginInit(id, init, manifest);",
		"editorManager.openFile(uri, { focus: true });",
	];
	return lines[index % lines.length];
}).join("\n");
</script>

<template>
	<div class="pdir">
		<div class="pdir__matrix" aria-hidden="true">
			<pre>{{ matrix }}</pre>
			<pre>{{ matrix }}</pre>
		</div>

		<header class="pdir__hero">
			<nav class="pdir__crumbs" aria-label="Breadcrumb">
				<a href="/">Acode</a>
				<span aria-hidden="true">/</span>
				<span aria-current="page">Plugins</span>
			</nav>

			<div class="pdir__hero-grid">
				<div>
					<p class="pdir__eyebrow">
						<span class="pdir__pulse" aria-hidden="true" />
						Registry snapshot · {{ snapshotDate }}
					</p>
					<h1>Plugin Directory</h1>
					<p class="pdir__lede">
						Every plugin in the Acode registry, in one filterable index.
						Search, compare and copy an install link without leaving the
						editor's documentation.
					</p>
				</div>

				<dl class="pdir__stats">
					<div>
						<dt>Plugins</dt>
						<dd>{{ plugins.length }}</dd>
					</div>
					<div>
						<dt>Installs</dt>
						<dd>{{ (totalDownloads / 1_000_000).toFixed(1) }}M</dd>
					</div>
					<div>
						<dt>Verified authors</dt>
						<dd>{{ verifiedAuthors }}</dd>
					</div>
				</dl>
			</div>
		</header>

		<div class="pdir__shell">
			<button
				type="button"
				class="pdir__filters-toggle"
				:aria-expanded="filtersOpen"
				aria-controls="plugin-filters"
				@click="filtersOpen = !filtersOpen"
			>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="M4 7h16" />
					<path d="M7 12h10" />
					<path d="M10 17h4" />
				</svg>
				<span>Filters</span>
				<span v-if="activeFilters" class="pdir__filters-count">
					{{ activeFilters }}
				</span>
				<svg
					class="pdir__filters-chevron"
					:class="{ 'is-open': filtersOpen }"
					viewBox="0 0 24 24"
					aria-hidden="true"
				>
					<path d="m6 9 6 6 6-6" />
				</svg>
			</button>

			<PluginFilterPanel
				id="plugin-filters"
				:class="{ 'is-open': filtersOpen }"
				v-model:category="category"
				v-model:editor="editor"
				v-model:price="price"
				v-model:verified-only="verifiedOnly"
				:active-count="activeFilters"
				@reset="resetFilters"
			/>

			<main class="pdir__stage">
				<div class="pdir__toolbar">
					<div class="pdir__search">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<circle cx="11" cy="11" r="7" />
							<path d="m20 20-3.5-3.5" />
						</svg>
						<input
							ref="searchField"
							v-model="query"
							type="search"
							placeholder="Search plugins…  v:1.2   a:author   cat:theme"
							aria-label="Search plugins"
							autocomplete="off"
							spellcheck="false"
						/>
						<button
							v-if="query"
							type="button"
							class="pdir__clear"
							aria-label="Clear search"
							@click="query = ''"
						>
							✕
						</button>
						<kbd v-else aria-hidden="true">/</kbd>
					</div>

					<div class="pdir__tabs" role="group" aria-label="Sort plugins">
						<button
							v-for="option in sortOptions"
							:key="option.id"
							type="button"
							class="pdir__tab"
							:class="{ 'is-active': sort === option.id }"
							:aria-pressed="sort === option.id"
							@click="sort = option.id"
						>
							{{ option.label }}
						</button>
					</div>
				</div>

				<div class="pdir__status" aria-live="polite">
					<span class="pdir__count">
						{{ sorted.length }} <span>/ {{ plugins.length }}</span> plugins
					</span>
					<button
						v-if="activeFilters"
						type="button"
						class="pdir__reset"
						@click="resetFilters"
					>
						Clear filters
					</button>
				</div>

				<ol v-if="sorted.length" class="pdir__list">
					<li v-for="plugin in sorted" :key="plugin.id">
						<PluginRow :plugin="plugin" :max-downloads="maxDownloads" />
					</li>
				</ol>

				<div v-else class="pdir__empty">
					<p class="pdir__empty-prompt">$ find plugins --matching</p>
					<p>No plugin matches this query.</p>
					<button type="button" @click="resetFilters">Reset the directory</button>
				</div>

				<p class="pdir__source">
					Registry data from
					<a href="https://acode.app/api/plugins" target="_blank" rel="noreferrer">
						acode.app/api/plugins
					</a>
					· snapshot {{ snapshotDate }}.
				</p>
			</main>
		</div>
	</div>
</template>

<style scoped>
.pdir {
	--pd-bg: #080a0c;
	--pd-surface: #0f172a;
	--pd-cyan: #22d3ee;
	--pd-lime: #bef264;
	--pd-amber: #fbbf24;
	--pd-text: #f8fafc;
	--pd-muted: #94a3b8;
	--pd-faint: #8494a9;
	--pd-line: rgba(148, 163, 184, 0.16);
	--pd-line-strong: rgba(148, 163, 184, 0.3);

	position: relative;
	min-height: 100vh;
	padding-bottom: 80px;
	overflow: hidden;
	background: var(--pd-bg);
	color: var(--pd-text);
	font-family: var(--vp-font-family-base);
}

.pdir__matrix {
	position: fixed;
	inset: 0;
	display: flex;
	gap: 80px;
	padding: 0 24px;
	overflow: hidden;
	opacity: 0.05;
	pointer-events: none;
	mask-image: linear-gradient(180deg, transparent, #000 12%, #000 88%, transparent);
}

.pdir__matrix pre {
	margin: 0;
	color: var(--pd-cyan);
	font-family: var(--vp-font-family-mono);
	font-size: 0.72rem;
	line-height: 2.2;
	white-space: pre;
	animation: pdir-scroll 70s linear infinite;
}

.pdir__matrix pre:last-child {
	animation-duration: 95s;
	animation-direction: reverse;
	color: var(--pd-lime);
}

.pdir__hero,
.pdir__shell {
	position: relative;
	z-index: 1;
	width: 100%;
	max-width: 1320px;
	margin: 0 auto;
	padding-inline: 32px;
}

.pdir__hero {
	padding-top: 40px;
	padding-bottom: 28px;
}

.pdir__crumbs {
	display: flex;
	align-items: center;
	gap: 8px;
	color: var(--pd-faint);
	font-family: var(--vp-font-family-mono);
	font-size: 0.7rem;
	letter-spacing: 0.04em;
}

.pdir__crumbs a {
	color: var(--pd-muted);
	text-decoration: none;
}

.pdir__crumbs a:hover {
	color: var(--pd-cyan);
}

.pdir__crumbs span[aria-current="page"] {
	color: var(--pd-cyan);
}

.pdir__hero-grid {
	display: grid;
	grid-template-columns: minmax(0, 1fr) auto;
	align-items: end;
	gap: 40px;
	margin-top: 26px;
}

.pdir__eyebrow {
	display: flex;
	align-items: center;
	gap: 8px;
	margin: 0 0 12px;
	color: var(--pd-muted);
	font-family: var(--vp-font-family-mono);
	font-size: 0.68rem;
	letter-spacing: 0.16em;
	text-transform: uppercase;
}

.pdir__pulse {
	width: 6px;
	height: 6px;
	border-radius: 50%;
	background: var(--pd-lime);
	box-shadow: 0 0 8px var(--pd-lime);
	animation: pdir-pulse 2.4s ease-in-out infinite;
}

.pdir h1 {
	margin: 0;
	color: var(--pd-text);
	font-size: clamp(2.3rem, 5vw, 3.6rem);
	font-weight: 700;
	letter-spacing: -0.02em;
	line-height: 1.02;
}

.pdir__lede {
	max-width: 56ch;
	margin: 14px 0 0;
	color: var(--pd-muted);
	font-size: 1rem;
	line-height: 1.6;
	text-wrap: pretty;
}

.pdir__stats {
	display: grid;
	grid-template-columns: repeat(3, auto);
	gap: 0;
	margin: 0;
	border: 1px solid var(--pd-line);
	border-radius: 10px;
	background: rgba(15, 23, 42, 0.55);
}

.pdir__stats div {
	padding: 12px 18px;
	border-left: 1px solid var(--pd-line);
}

.pdir__stats div:first-child {
	border-left: 0;
}

.pdir__stats dt {
	color: var(--pd-faint);
	font-family: var(--vp-font-family-mono);
	font-size: 0.6rem;
	letter-spacing: 0.12em;
	text-transform: uppercase;
	white-space: nowrap;
}

.pdir__stats dd {
	margin: 4px 0 0;
	color: var(--pd-cyan);
	font-family: var(--vp-font-family-mono);
	font-size: 1.15rem;
	font-weight: 500;
}

.pdir__shell {
	display: grid;
	grid-template-columns: 232px minmax(0, 1fr);
	align-items: start;
	gap: 28px;
}

.pdir__stage {
	min-width: 0;
}

.pdir__filters-toggle {
	display: none;
	align-items: center;
	gap: 10px;
	width: 100%;
	padding: 11px 14px;
	border: 1px solid var(--pd-line-strong);
	border-radius: 8px;
	background: var(--pd-surface);
	color: var(--pd-text);
	font-family: var(--vp-font-family-mono);
	font-size: 0.72rem;
	letter-spacing: 0.08em;
	text-transform: uppercase;
	cursor: pointer;
}

.pdir__filters-toggle svg {
	width: 15px;
	height: 15px;
	fill: none;
	stroke: var(--pd-cyan);
	stroke-width: 1.8;
	stroke-linecap: round;
	stroke-linejoin: round;
}

.pdir__filters-toggle span:nth-of-type(1) {
	flex: 1;
	text-align: left;
}

.pdir__filters-count {
	display: grid;
	place-items: center;
	min-width: 18px;
	height: 18px;
	padding: 0 4px;
	border-radius: 3px;
	background: rgba(34, 211, 238, 0.14);
	color: var(--pd-cyan);
	font-size: 0.64rem;
}

.pdir__filters-chevron {
	transition: transform 0.2s ease;
}

.pdir__filters-chevron.is-open {
	transform: rotate(180deg);
}

.pdir__toolbar {
	position: sticky;
	top: var(--vp-nav-height);
	z-index: 4;
	display: flex;
	align-items: center;
	gap: 14px;
	padding: 12px 0;
	background: rgba(8, 10, 12, 0.92);
	backdrop-filter: blur(14px);
}

.pdir__search {
	position: relative;
	display: flex;
	flex: 1;
	align-items: center;
	gap: 10px;
	min-width: 0;
	height: 44px;
	padding: 0 12px;
	border: 1px solid var(--pd-line-strong);
	border-radius: 8px;
	background: var(--pd-surface);
	transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.pdir__search:focus-within {
	border-color: var(--pd-cyan);
	box-shadow: 0 0 0 1px rgba(34, 211, 238, 0.25), 0 0 24px rgba(34, 211, 238, 0.12);
}

.pdir__search svg {
	flex: 0 0 auto;
	width: 16px;
	height: 16px;
	fill: none;
	stroke: var(--pd-cyan);
	stroke-width: 1.8;
	stroke-linecap: round;
}

.pdir__search input {
	flex: 1;
	min-width: 0;
	height: 100%;
	padding: 0;
	border: 0;
	background: transparent;
	color: var(--pd-text);
	font-family: var(--vp-font-family-mono);
	font-size: 0.82rem;
	outline: none;
}

.pdir__search input::placeholder {
	color: var(--pd-faint);
}

.pdir__search input::-webkit-search-cancel-button {
	display: none;
}

.pdir__search kbd {
	padding: 2px 6px;
	border: 1px solid var(--pd-line-strong);
	border-radius: 4px;
	color: var(--pd-faint);
	font-family: var(--vp-font-family-mono);
	font-size: 0.66rem;
}

.pdir__clear {
	display: grid;
	place-items: center;
	width: 22px;
	height: 22px;
	padding: 0;
	border: 1px solid var(--pd-line);
	border-radius: 4px;
	background: transparent;
	color: var(--pd-muted);
	font-size: 0.66rem;
	cursor: pointer;
}

.pdir__clear:hover {
	border-color: var(--pd-cyan);
	color: var(--pd-cyan);
}

.pdir__tabs {
	display: flex;
	flex: 0 0 auto;
	gap: 2px;
	padding: 3px;
	border: 1px solid var(--pd-line);
	border-radius: 8px;
	background: rgba(15, 23, 42, 0.6);
}

.pdir__tab {
	padding: 8px 11px;
	border: 0;
	border-radius: 5px;
	background: transparent;
	color: var(--pd-muted);
	font-family: var(--vp-font-family-mono);
	font-size: 0.68rem;
	letter-spacing: 0.02em;
	white-space: nowrap;
	cursor: pointer;
	transition: color 0.15s ease, background-color 0.15s ease;
}

.pdir__tab:hover {
	color: var(--pd-text);
}

.pdir__tab.is-active {
	background: rgba(34, 211, 238, 0.12);
	color: var(--pd-cyan);
	box-shadow: inset 0 0 0 1px rgba(34, 211, 238, 0.3);
}

.pdir__status {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	padding: 10px 2px 12px;
	border-bottom: 1px solid var(--pd-line);
}

.pdir__count {
	color: var(--pd-muted);
	font-family: var(--vp-font-family-mono);
	font-size: 0.72rem;
	letter-spacing: 0.04em;
}

.pdir__count span {
	color: var(--pd-faint);
}

.pdir__reset {
	padding: 3px 8px;
	border: 1px solid var(--pd-line);
	border-radius: 4px;
	background: transparent;
	color: var(--pd-muted);
	font-family: var(--vp-font-family-mono);
	font-size: 0.66rem;
	cursor: pointer;
}

.pdir__reset:hover {
	border-color: var(--pd-cyan);
	color: var(--pd-cyan);
}

.pdir__list {
	display: flex;
	flex-direction: column;
	gap: 8px;
	margin: 0;
	padding: 14px 0 0;
	list-style: none;
}

.pdir__empty {
	padding: 60px 20px;
	border: 1px dashed var(--pd-line-strong);
	border-radius: 10px;
	margin-top: 14px;
	text-align: center;
}

.pdir__empty-prompt {
	margin: 0 0 10px;
	color: var(--pd-lime);
	font-family: var(--vp-font-family-mono);
	font-size: 0.72rem;
}

.pdir__empty p {
	margin: 0;
	color: var(--pd-muted);
	font-size: 0.9rem;
}

.pdir__empty button {
	margin-top: 16px;
	padding: 8px 14px;
	border: 1px solid rgba(34, 211, 238, 0.35);
	border-radius: 6px;
	background: rgba(34, 211, 238, 0.08);
	color: var(--pd-cyan);
	font-family: var(--vp-font-family-mono);
	font-size: 0.7rem;
	cursor: pointer;
}

.pdir__source {
	margin: 26px 0 0;
	padding-top: 16px;
	border-top: 1px solid var(--pd-line);
	color: var(--pd-faint);
	font-size: 0.72rem;
	line-height: 1.6;
}

.pdir__source a {
	color: var(--pd-muted);
	text-decoration: none;
	border-bottom: 1px solid var(--pd-line-strong);
}

.pdir__source a:hover {
	color: var(--pd-cyan);
	border-color: var(--pd-cyan);
}

.pdir a:focus-visible,
.pdir button:focus-visible {
	outline: 2px solid var(--pd-cyan);
	outline-offset: 2px;
}

@keyframes pdir-scroll {
	from {
		transform: translateY(0);
	}
	to {
		transform: translateY(-50%);
	}
}

@keyframes pdir-pulse {
	0%,
	100% {
		opacity: 1;
	}
	50% {
		opacity: 0.35;
	}
}

@media (prefers-reduced-motion: reduce) {
	.pdir__matrix pre,
	.pdir__pulse {
		animation: none;
	}

	.pdir__toolbar,
	.pdir__search,
	.pdir__tab {
		transition: none;
	}
}

@media (max-width: 1100px) {
	.pdir__hero-grid {
		grid-template-columns: minmax(0, 1fr);
		align-items: start;
		gap: 22px;
	}

	.pdir__stats {
		justify-self: start;
	}
}

@media (max-width: 900px) {
	.pdir__hero,
	.pdir__shell {
		padding-inline: 20px;
	}

	.pdir__hero {
		padding-top: 28px;
	}

	.pdir__shell {
		grid-template-columns: minmax(0, 1fr);
		gap: 18px;
	}

	.pdir__filters-toggle {
		display: flex;
		grid-column: 1 / -1;
	}

	.pdir__shell :deep(.pfilter) {
		display: none;
	}

	.pdir__shell :deep(.pfilter.is-open) {
		display: flex;
	}

	.pdir__toolbar {
		top: 0;
		flex-direction: column;
		align-items: stretch;
		gap: 8px;
	}

	.pdir__tabs {
		justify-content: flex-start;
		overflow-x: auto;
	}

	.pdir__stats {
		width: 100%;
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}

	.pdir__stats div {
		padding: 10px 12px;
	}
}

@media (max-width: 560px) {
	.pdir__stats {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}

	.pdir__stats dt {
		font-size: 0.54rem;
		letter-spacing: 0.06em;
	}

	.pdir__stats dd {
		font-size: 0.95rem;
	}

	.pdir__lede {
		font-size: 0.92rem;
	}
}
</style>
