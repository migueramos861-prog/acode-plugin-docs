<script setup lang="ts">
// biome-ignore-all lint/correctness/noUnusedVariables: bindings are used in the template
// biome-ignore-all lint/correctness/noUnusedImports: bindings are used in the template
import { computed } from "vue";
import { categories, type PluginCategory, plugins } from "../data/plugins";

const category = defineModel<PluginCategory | "All">("category", {
	required: true,
});
const editor = defineModel<"any" | "cm" | "universal">("editor", {
	required: true,
});
const price = defineModel<"any" | "free" | "paid">("price", {
	required: true,
});
const verifiedOnly = defineModel<boolean>("verifiedOnly", { required: true });

defineProps<{ activeCount: number }>();
const emit = defineEmits<{ reset: [] }>();

const categoryCounts = computed(() => {
	const counts = new Map<PluginCategory, number>();
	for (const plugin of plugins) {
		counts.set(plugin.category, (counts.get(plugin.category) ?? 0) + 1);
	}
	return counts;
});

const editorCounts = computed(() => ({
	any: plugins.length,
	cm: plugins.filter((plugin) => plugin.supportedEditor === "cm").length,
	universal: plugins.filter((plugin) => plugin.supportedEditor === "all")
		.length,
}));

const priceCounts = computed(() => ({
	free: plugins.filter((plugin) => plugin.price === 0).length,
	paid: plugins.filter((plugin) => plugin.price > 0).length,
}));

const verifiedCount = computed(
	() => plugins.filter((plugin) => plugin.authorVerified).length,
);
</script>

<template>
	<aside class="pfilter" aria-label="Filter plugins">
		<div class="pfilter__head">
			<span class="pfilter__label">Explorer</span>
			<button
				v-if="activeCount"
				type="button"
				class="pfilter__reset"
				@click="emit('reset')"
			>
				Reset {{ activeCount }}
			</button>
		</div>

		<section class="pfilter__group">
			<h2 class="pfilter__title">Category</h2>
			<ul class="pfilter__tree">
				<li>
					<button
						type="button"
						class="pfilter__node"
						:class="{ 'is-active': category === 'All' }"
						:aria-pressed="category === 'All'"
						@click="category = 'All'"
					>
						<span class="pfilter__branch" aria-hidden="true">∟</span>
						<span class="pfilter__name">All plugins</span>
						<span class="pfilter__count">{{ plugins.length }}</span>
					</button>
				</li>
				<li v-for="name in categories" :key="name">
					<button
						type="button"
						class="pfilter__node"
						:class="[`is-${name.toLowerCase()}`, { 'is-active': category === name }]"
						:aria-pressed="category === name"
						@click="category = name"
					>
						<span class="pfilter__branch" aria-hidden="true">∟</span>
						<span class="pfilter__name">{{ name }}</span>
						<span class="pfilter__count">{{ categoryCounts.get(name) ?? 0 }}</span>
					</button>
				</li>
			</ul>
		</section>

		<section class="pfilter__group">
			<h2 class="pfilter__title">Editor</h2>
			<ul class="pfilter__options">
				<li>
					<button
						type="button"
						class="pfilter__option"
						:class="{ 'is-active': editor === 'any' }"
						:aria-pressed="editor === 'any'"
						@click="editor = 'any'"
					>
						<span>Any editor</span>
						<span class="pfilter__count">{{ editorCounts.any }}</span>
					</button>
				</li>
				<li>
					<button
						type="button"
						class="pfilter__option"
						:class="{ 'is-active': editor === 'cm' }"
						:aria-pressed="editor === 'cm'"
						@click="editor = 'cm'"
					>
						<span>CodeMirror 6</span>
						<span class="pfilter__count">{{ editorCounts.cm }}</span>
					</button>
				</li>
				<li>
					<button
						type="button"
						class="pfilter__option"
						:class="{ 'is-active': editor === 'universal' }"
						:aria-pressed="editor === 'universal'"
						@click="editor = 'universal'"
					>
						<span>Universal</span>
						<span class="pfilter__count">{{ editorCounts.universal }}</span>
					</button>
				</li>
			</ul>
		</section>

		<section class="pfilter__group">
			<h2 class="pfilter__title">Price</h2>
			<ul class="pfilter__options">
				<li>
					<button
						type="button"
						class="pfilter__option"
						:class="{ 'is-active': price === 'any' }"
						:aria-pressed="price === 'any'"
						@click="price = 'any'"
					>
						<span>Any price</span>
					</button>
				</li>
				<li>
					<button
						type="button"
						class="pfilter__option"
						:class="{ 'is-active': price === 'free' }"
						:aria-pressed="price === 'free'"
						@click="price = 'free'"
					>
						<span>Free</span>
						<span class="pfilter__count">{{ priceCounts.free }}</span>
					</button>
				</li>
				<li>
					<button
						type="button"
						class="pfilter__option"
						:class="{ 'is-active': price === 'paid' }"
						:aria-pressed="price === 'paid'"
						@click="price = 'paid'"
					>
						<span>Paid</span>
						<span class="pfilter__count">{{ priceCounts.paid }}</span>
					</button>
				</li>
			</ul>
		</section>

		<section class="pfilter__group">
			<h2 class="pfilter__title">Author</h2>
			<label class="pfilter__toggle">
				<input v-model="verifiedOnly" type="checkbox" />
				<span class="pfilter__switch" aria-hidden="true" />
				<span class="pfilter__toggle-text">
					Verified only
					<span class="pfilter__count">{{ verifiedCount }}</span>
				</span>
			</label>
		</section>

		<p class="pfilter__hint">
			Search accepts <code>v:1.2</code>, <code>a:author</code> and
			<code>cat:theme</code>.
		</p>
	</aside>
</template>

<style scoped>
.pfilter {
	position: sticky;
	top: calc(var(--vp-nav-height) + 24px);
	max-height: calc(100vh - var(--vp-nav-height) - 48px);
	overflow-y: auto;
	overscroll-behavior: contain;
	display: flex;
	flex-direction: column;
	gap: 22px;
	padding: 18px 16px 20px;
	border: 1px solid var(--pd-line);
	border-radius: 12px;
	background: linear-gradient(180deg, rgba(15, 23, 42, 0.72), rgba(15, 23, 42, 0.35));
	font-family: var(--vp-font-family-base);
}

.pfilter__head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	padding-bottom: 12px;
	border-bottom: 1px solid var(--pd-line);
}

.pfilter__label {
	font-family: var(--vp-font-family-mono);
	font-size: 0.68rem;
	font-weight: 500;
	letter-spacing: 0.16em;
	text-transform: uppercase;
	color: var(--pd-cyan);
}

.pfilter__reset {
	padding: 2px 6px;
	border: 1px solid var(--pd-line);
	border-radius: 4px;
	background: transparent;
	color: var(--pd-muted);
	font-family: var(--vp-font-family-mono);
	font-size: 0.66rem;
	cursor: pointer;
	transition: color 0.15s ease, border-color 0.15s ease;
}

.pfilter__reset:hover {
	border-color: var(--pd-cyan);
	color: var(--pd-cyan);
}

.pfilter__group {
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.pfilter__title {
	margin: 0;
	font-family: var(--vp-font-family-mono);
	font-size: 0.66rem;
	font-weight: 500;
	letter-spacing: 0.12em;
	text-transform: uppercase;
	color: var(--pd-faint);
}

.pfilter__tree,
.pfilter__options {
	display: flex;
	flex-direction: column;
	gap: 1px;
	margin: 0;
	padding: 0;
	list-style: none;
}

.pfilter__node,
.pfilter__option {
	display: flex;
	align-items: center;
	gap: 8px;
	width: 100%;
	padding: 6px 8px;
	border: 1px solid transparent;
	border-radius: 5px;
	background: transparent;
	color: var(--pd-muted);
	font-size: 0.84rem;
	font-weight: 450;
	text-align: left;
	cursor: pointer;
	transition: color 0.15s ease, background-color 0.15s ease, border-color 0.15s ease;
}

.pfilter__node:hover,
.pfilter__option:hover {
	background: rgba(34, 211, 238, 0.06);
	color: var(--pd-text);
}

.pfilter__node.is-active,
.pfilter__option.is-active {
	border-color: rgba(34, 211, 238, 0.28);
	background: rgba(34, 211, 238, 0.09);
	color: var(--pd-text);
}

.pfilter__branch {
	width: 10px;
	color: var(--pd-faint);
	font-family: var(--vp-font-family-mono);
	font-size: 0.7rem;
}

.pfilter__node.is-ai .pfilter__branch {
	color: var(--pd-cyan);
}

.pfilter__node.is-language .pfilter__branch {
	color: var(--pd-lime);
}

.pfilter__node.is-formatter .pfilter__branch {
	color: #c4b5fd;
}

.pfilter__node.is-theme .pfilter__branch {
	color: #f9a8d4;
}

.pfilter__node.is-ui .pfilter__branch {
	color: #93c5fd;
}

.pfilter__node.is-tools .pfilter__branch {
	color: var(--pd-amber);
}

.pfilter__name,
.pfilter__option span:first-child {
	flex: 1;
	min-width: 0;
}

.pfilter__count {
	font-family: var(--vp-font-family-mono);
	font-size: 0.68rem;
	color: var(--pd-faint);
}

.pfilter__node.is-active .pfilter__count,
.pfilter__option.is-active .pfilter__count {
	color: var(--pd-cyan);
}

.pfilter__toggle {
	display: flex;
	align-items: center;
	gap: 10px;
	cursor: pointer;
}

.pfilter__toggle input {
	position: absolute;
	width: 1px;
	height: 1px;
	opacity: 0;
}

.pfilter__switch {
	position: relative;
	flex: 0 0 auto;
	width: 30px;
	height: 17px;
	border: 1px solid var(--pd-line-strong);
	border-radius: 999px;
	background: rgba(148, 163, 184, 0.1);
	transition: background-color 0.18s ease, border-color 0.18s ease;
}

.pfilter__switch::after {
	content: "";
	position: absolute;
	top: 2px;
	left: 2px;
	width: 11px;
	height: 11px;
	border-radius: 50%;
	background: var(--pd-muted);
	transition: transform 0.18s ease, background-color 0.18s ease;
}

.pfilter__toggle input:checked + .pfilter__switch {
	border-color: var(--pd-lime);
	background: rgba(190, 242, 100, 0.16);
}

.pfilter__toggle input:checked + .pfilter__switch::after {
	transform: translateX(13px);
	background: var(--pd-lime);
}

.pfilter__toggle input:focus-visible + .pfilter__switch {
	outline: 2px solid var(--pd-cyan);
	outline-offset: 2px;
}

.pfilter__toggle-text {
	display: flex;
	flex: 1;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	color: var(--pd-muted);
	font-size: 0.84rem;
}

.pfilter__hint {
	margin: 0;
	padding-top: 14px;
	border-top: 1px solid var(--pd-line);
	color: var(--pd-faint);
	font-size: 0.72rem;
	line-height: 1.6;
}

.pfilter__hint code {
	padding: 1px 4px;
	border: 1px solid var(--pd-line);
	border-radius: 3px;
	background: rgba(34, 211, 238, 0.06);
	color: var(--pd-cyan);
	font-family: var(--vp-font-family-mono);
	font-size: 0.68rem;
}

@media (max-width: 900px) {
	.pfilter {
		position: static;
		max-height: none;
		overflow: visible;
		gap: 18px;
	}

	.pfilter__tree {
		flex-direction: row;
		flex-wrap: wrap;
	}

	.pfilter__node {
		width: auto;
		border-color: var(--pd-line);
	}

	.pfilter__branch {
		display: none;
	}

	.pfilter__options {
		flex-direction: row;
		flex-wrap: wrap;
	}

	.pfilter__option {
		width: auto;
		border-color: var(--pd-line);
	}
}
</style>
