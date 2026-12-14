<script setup lang="ts">
// biome-ignore-all lint/correctness/noUnusedVariables: bindings are used in the template
// biome-ignore-all lint/correctness/noUnusedImports: bindings are used in the template
import { computed, onBeforeUnmount, ref } from "vue";
import { formatCount, formatDate, isNew, type Plugin } from "../data/plugins";

const props = defineProps<{ plugin: Plugin; maxDownloads: number }>();

const open = ref(false);
const copied = ref<"link" | "id" | null>(null);
let copyTimer: number | undefined;

const initials = computed(() =>
	props.plugin.name
		.replace(/[^a-z0-9]/gi, "")
		.slice(0, 2)
		.toUpperCase(),
);

const installUrl = computed(
	() => `https://acode.app/plugin/${props.plugin.id}`,
);

const barWidth = computed(() =>
	Math.max(2, Math.round((props.plugin.downloads / props.maxDownloads) * 100)),
);

const hasMeta = computed(() => Boolean(props.plugin.description));

function toggle() {
	open.value = !open.value;
}

async function copy(value: string, kind: "link" | "id") {
	try {
		await navigator.clipboard.writeText(value);
	} catch {
		const field = document.createElement("textarea");
		field.value = value;
		field.setAttribute("readonly", "");
		field.style.position = "fixed";
		field.style.opacity = "0";
		document.body.appendChild(field);
		field.select();
		document.execCommand("copy");
		field.remove();
	}
	copied.value = kind;
	window.clearTimeout(copyTimer);
	copyTimer = window.setTimeout(() => {
		copied.value = null;
	}, 1600);
}

onBeforeUnmount(() => window.clearTimeout(copyTimer));
</script>

<template>
	<article class="prow" :class="{ 'is-open': open }">
		<div class="prow__main" @click="toggle">
			<span class="prow__glyph" :class="`is-${plugin.category.toLowerCase()}`" aria-hidden="true">
				{{ initials }}
			</span>

			<div class="prow__body">
				<div class="prow__title">
					<button
						type="button"
						class="prow__name"
						:aria-expanded="open"
						:aria-controls="`plugin-detail-${plugin.id}`"
						@click.stop="toggle"
					>
						{{ plugin.name }}
					</button>
					<span v-if="plugin.authorVerified" class="prow__badge is-verified">
						<span class="prow__dot" aria-hidden="true" />
						verified
					</span>
					<span v-if="isNew(plugin)" class="prow__badge is-new">new</span>
					<span v-if="plugin.price > 0" class="prow__badge is-paid">
						${{ plugin.price }}
					</span>
				</div>

				<p v-if="hasMeta" class="prow__desc">{{ plugin.description }}</p>

				<div class="prow__meta">
					<span class="prow__version">v{{ plugin.version }}</span>
					<span class="prow__author">{{ plugin.author }}</span>
					<span class="prow__installs">
						{{ formatCount(plugin.downloads) }} installs
						<span class="prow__spark" aria-hidden="true">
							<span class="prow__spark-fill" :style="{ width: `${barWidth}%` }" />
						</span>
					</span>
					<span class="prow__updated">updated {{ formatDate(plugin.updated) }}</span>
					<span class="prow__category">{{ plugin.category }}</span>
				</div>
			</div>

			<div class="prow__actions" @click.stop>
				<button
					type="button"
					class="prow__action"
					:class="{ 'is-done': copied === 'link' }"
					:aria-label="`Copy install link for ${plugin.name}`"
					@click="copy(installUrl, 'link')"
				>
					<svg v-if="copied !== 'link'" viewBox="0 0 24 24" aria-hidden="true">
						<rect x="9" y="9" width="11" height="11" rx="2" />
						<path d="M5 15V5a2 2 0 0 1 2-2h10" />
					</svg>
					<svg v-else viewBox="0 0 24 24" aria-hidden="true">
						<path d="m4 12 5 5L20 6" />
					</svg>
					<span>{{ copied === "link" ? "copied" : "copy" }}</span>
				</button>

				<a
					class="prow__action prow__action--link"
					:href="installUrl"
					target="_blank"
					rel="noreferrer"
					:aria-label="`Open ${plugin.name} in the Acode registry`"
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M14 4h6v6" />
						<path d="M20 4 11 13" />
						<path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
					</svg>
				</a>

				<button
					type="button"
					class="prow__chevron"
					:class="{ 'is-open': open }"
					:aria-label="`${open ? 'Hide' : 'Show'} details for ${plugin.name}`"
					:aria-expanded="open"
					:aria-controls="`plugin-detail-${plugin.id}`"
					@click="toggle"
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="m6 9 6 6 6-6" />
					</svg>
				</button>
			</div>
		</div>

		<div class="prow__command" @click.stop>
			<span class="prow__command-prompt" aria-hidden="true">$</span>
			<span class="prow__command-text">acode.app/plugin/{{ plugin.id }}</span>
			<button
				type="button"
				class="prow__command-copy"
				:aria-label="`Copy install link for ${plugin.name}`"
				@click="copy(installUrl, 'link')"
			>
				{{ copied === "link" ? "copied" : "copy link" }}
			</button>
		</div>

		<div
			:id="`plugin-detail-${plugin.id}`"
			class="prow__detail"
			:aria-hidden="!open"
			:inert="!open"
		>
			<div class="prow__detail-clip">
				<div class="prow__detail-grid">
					<div class="prow__readme">
						<h3>About</h3>
						<p>
							{{ plugin.description || `${plugin.name} is a ${plugin.category.toLowerCase()} plugin for the Acode editor.` }}
						</p>
						<ul v-if="plugin.keywords.length" class="prow__tags" aria-label="Keywords">
							<li v-for="keyword in plugin.keywords.slice(0, 6)" :key="keyword">
								#{{ keyword }}
							</li>
						</ul>
					</div>

					<dl class="prow__specs">
						<div>
							<dt>Version</dt>
							<dd class="is-mono">{{ plugin.version }}</dd>
						</div>
						<div>
							<dt>Updated</dt>
							<dd>{{ formatDate(plugin.updated) }}</dd>
						</div>
						<div>
							<dt>License</dt>
							<dd>{{ plugin.license || "Not specified" }}</dd>
						</div>
						<div>
							<dt>Editor</dt>
							<dd>{{ plugin.supportedEditor === "cm" ? "CodeMirror 6" : "Universal" }}</dd>
						</div>
						<div>
							<dt>Installs</dt>
							<dd>{{ plugin.downloads.toLocaleString("en-US") }}</dd>
						</div>
						<div>
							<dt>Votes</dt>
							<dd>+{{ plugin.votesUp }} / −{{ plugin.votesDown }}</dd>
						</div>
						<div>
							<dt>Comments</dt>
							<dd>{{ plugin.comments }}</dd>
						</div>
						<div class="prow__spec-id">
							<dt>Plugin ID</dt>
							<dd>
								<code>{{ plugin.id }}</code>
								<button
									type="button"
									:aria-label="`Copy the ID of ${plugin.name}`"
									@click.stop="copy(plugin.id, 'id')"
								>
									{{ copied === "id" ? "copied" : "copy" }}
								</button>
							</dd>
						</div>
					</dl>
				</div>

				<div class="prow__detail-actions">
					<a :href="installUrl" target="_blank" rel="noreferrer">
						Open in registry
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M7 17 17 7" />
							<path d="M8 7h9v9" />
						</svg>
					</a>
					<a
						v-if="plugin.repository"
						:href="plugin.repository"
						target="_blank"
						rel="noreferrer"
					>
						Source repository
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M7 17 17 7" />
							<path d="M8 7h9v9" />
						</svg>
					</a>
				</div>
			</div>
		</div>
	</article>
</template>

<style scoped>
.prow {
	position: relative;
	border: 1px solid var(--pd-line);
	border-radius: 10px;
	background: var(--pd-surface);
	transition: border-color 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease;
}

.prow:hover,
.prow:focus-within {
	border-color: rgba(34, 211, 238, 0.35);
	box-shadow: 0 0 0 1px rgba(34, 211, 238, 0.08), 0 12px 32px rgba(0, 0, 0, 0.35);
}

.prow.is-open {
	border-color: rgba(34, 211, 238, 0.45);
	background: linear-gradient(180deg, rgba(15, 23, 42, 0.95), rgba(8, 10, 12, 0.9));
}

.prow__main {
	display: grid;
	grid-template-columns: 46px minmax(0, 1fr) auto;
	align-items: center;
	gap: 16px;
	padding: 16px 18px;
	cursor: pointer;
}

.prow__glyph {
	display: grid;
	place-items: center;
	width: 46px;
	height: 46px;
	border: 1px solid var(--pd-line-strong);
	border-radius: 8px;
	background: rgba(148, 163, 184, 0.05);
	color: var(--pd-muted);
	font-family: var(--vp-font-family-mono);
	font-size: 0.8rem;
	font-weight: 500;
	letter-spacing: 0.04em;
	transition: border-color 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
}

.prow:hover .prow__glyph,
.prow.is-open .prow__glyph {
	border-color: currentColor;
	box-shadow: inset 0 0 18px rgba(34, 211, 238, 0.08);
}

.prow__glyph.is-ai {
	color: var(--pd-cyan);
}

.prow__glyph.is-language {
	color: var(--pd-lime);
}

.prow__glyph.is-formatter {
	color: #c4b5fd;
}

.prow__glyph.is-theme {
	color: #f9a8d4;
}

.prow__glyph.is-ui {
	color: #93c5fd;
}

.prow__glyph.is-tools {
	color: var(--pd-amber);
}

.prow__body {
	min-width: 0;
}

.prow__title {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
}

.prow__name {
	padding: 0;
	border: 0;
	background: none;
	color: var(--pd-text);
	font-family: var(--vp-font-family-base);
	font-size: 1.02rem;
	font-weight: 600;
	letter-spacing: -0.01em;
	text-align: left;
	cursor: pointer;
}

.prow__name:hover {
	color: var(--pd-cyan);
}

.prow__badge {
	display: inline-flex;
	align-items: center;
	gap: 5px;
	padding: 1px 6px;
	border: 1px solid transparent;
	border-radius: 3px;
	font-family: var(--vp-font-family-mono);
	font-size: 0.6rem;
	font-weight: 500;
	letter-spacing: 0.06em;
	text-transform: uppercase;
}

.prow__badge.is-verified {
	border-color: rgba(190, 242, 100, 0.28);
	background: rgba(190, 242, 100, 0.08);
	color: var(--pd-lime);
}

.prow__dot {
	width: 5px;
	height: 5px;
	border-radius: 50%;
	background: var(--pd-lime);
	box-shadow: 0 0 6px var(--pd-lime);
	animation: prow-pulse 2.4s ease-in-out infinite;
}

.prow__badge.is-new {
	border-color: rgba(34, 211, 238, 0.3);
	background: rgba(34, 211, 238, 0.08);
	color: var(--pd-cyan);
}

.prow__badge.is-paid {
	border-color: rgba(251, 191, 36, 0.3);
	background: rgba(251, 191, 36, 0.08);
	color: var(--pd-amber);
}

.prow__desc {
	display: -webkit-box;
	overflow: hidden;
	margin: 5px 0 0;
	color: var(--pd-muted);
	font-size: 0.86rem;
	line-height: 1.55;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 2;
}

.prow__meta {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 6px 14px;
	margin-top: 9px;
	color: var(--pd-faint);
	font-size: 0.72rem;
}

.prow__version {
	color: var(--pd-cyan);
	font-family: var(--vp-font-family-mono);
	font-size: 0.7rem;
}

.prow__author::before,
.prow__updated::before,
.prow__category::before {
	content: "·";
	margin-right: 14px;
	color: var(--pd-line-strong);
}

.prow__category {
	font-family: var(--vp-font-family-mono);
	font-size: 0.66rem;
	letter-spacing: 0.08em;
	text-transform: uppercase;
}

.prow__installs {
	display: inline-flex;
	align-items: center;
	gap: 8px;
}

.prow__spark {
	position: relative;
	display: inline-block;
	width: 54px;
	height: 3px;
	overflow: hidden;
	border-radius: 2px;
	background: rgba(148, 163, 184, 0.14);
}

.prow__spark-fill {
	position: absolute;
	inset: 0 auto 0 0;
	background: linear-gradient(90deg, rgba(34, 211, 238, 0.35), var(--pd-cyan));
	transition: width 0.4s ease;
}

.prow__actions {
	display: flex;
	align-items: center;
	gap: 6px;
}

.prow__action,
.prow__chevron {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	gap: 6px;
	height: 32px;
	padding: 0 9px;
	border: 1px solid var(--pd-line);
	border-radius: 6px;
	background: rgba(148, 163, 184, 0.04);
	color: var(--pd-muted);
	font-family: var(--vp-font-family-mono);
	font-size: 0.64rem;
	letter-spacing: 0.06em;
	text-transform: uppercase;
	text-decoration: none;
	cursor: pointer;
	transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;
}

.prow__action svg,
.prow__chevron svg {
	width: 14px;
	height: 14px;
	fill: none;
	stroke: currentColor;
	stroke-width: 1.8;
	stroke-linecap: round;
	stroke-linejoin: round;
}

.prow__action:hover,
.prow__chevron:hover {
	border-color: var(--pd-cyan);
	background: rgba(34, 211, 238, 0.08);
	color: var(--pd-cyan);
}

.prow__action.is-done {
	border-color: rgba(190, 242, 100, 0.4);
	color: var(--pd-lime);
}

.prow__action--link {
	padding: 0 7px;
}

.prow__chevron {
	width: 32px;
	padding: 0;
}

.prow__chevron svg {
	transition: transform 0.25s ease;
}

.prow__chevron.is-open svg {
	transform: rotate(180deg);
}

.prow__command {
	display: flex;
	align-items: center;
	gap: 8px;
	max-height: 0;
	overflow: hidden;
	padding: 0 18px;
	border-top: 1px solid transparent;
	opacity: 0;
	transition: max-height 0.22s ease, opacity 0.18s ease, padding 0.22s ease,
		border-color 0.22s ease;
}

.prow:hover .prow__command,
.prow:focus-within .prow__command {
	max-height: 40px;
	padding: 8px 18px;
	border-top-color: var(--pd-line);
	opacity: 1;
}

.prow__command-prompt {
	color: var(--pd-lime);
	font-family: var(--vp-font-family-mono);
	font-size: 0.72rem;
}

.prow__command-text {
	overflow: hidden;
	flex: 1;
	color: var(--pd-muted);
	font-family: var(--vp-font-family-mono);
	font-size: 0.7rem;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.prow__command-copy {
	padding: 2px 6px;
	border: 1px solid var(--pd-line);
	border-radius: 4px;
	background: transparent;
	color: var(--pd-cyan);
	font-family: var(--vp-font-family-mono);
	font-size: 0.62rem;
	letter-spacing: 0.06em;
	text-transform: uppercase;
	cursor: pointer;
}

.prow__command-copy:hover {
	border-color: var(--pd-cyan);
}

.prow__detail {
	display: grid;
	grid-template-rows: 0fr;
	transition: grid-template-rows 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.prow.is-open .prow__detail {
	grid-template-rows: 1fr;
}

.prow__detail-clip {
	overflow: hidden;
}

.prow__detail-grid {
	display: grid;
	grid-template-columns: minmax(0, 1.5fr) minmax(220px, 1fr);
	gap: 24px;
	padding: 18px 18px 4px;
	border-top: 1px solid var(--pd-line);
}

.prow__readme h3 {
	margin: 0 0 8px;
	color: var(--pd-faint);
	font-family: var(--vp-font-family-mono);
	font-size: 0.64rem;
	font-weight: 500;
	letter-spacing: 0.14em;
	text-transform: uppercase;
}

.prow__readme p {
	margin: 0;
	color: var(--pd-muted);
	font-size: 0.86rem;
	line-height: 1.7;
}

.prow__tags {
	display: flex;
	flex-wrap: wrap;
	gap: 6px;
	margin: 14px 0 0;
	padding: 0;
	list-style: none;
}

.prow__tags li {
	padding: 2px 7px;
	border: 1px solid var(--pd-line);
	border-radius: 3px;
	color: var(--pd-faint);
	font-family: var(--vp-font-family-mono);
	font-size: 0.64rem;
}

.prow__specs {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 10px 16px;
	margin: 0;
	padding: 14px;
	border: 1px solid var(--pd-line);
	border-radius: 8px;
	background: rgba(8, 10, 12, 0.45);
}

.prow__specs dt {
	color: var(--pd-faint);
	font-family: var(--vp-font-family-mono);
	font-size: 0.6rem;
	letter-spacing: 0.1em;
	text-transform: uppercase;
}

.prow__specs dd {
	margin: 3px 0 0;
	color: var(--pd-text);
	font-size: 0.78rem;
}

.prow__specs dd.is-mono {
	font-family: var(--vp-font-family-mono);
}

.prow__spec-id {
	grid-column: 1 / -1;
}

.prow__spec-id dd {
	display: flex;
	align-items: center;
	gap: 8px;
}

.prow__spec-id code {
	overflow: hidden;
	padding: 2px 6px;
	border: 1px solid var(--pd-line);
	border-radius: 3px;
	background: rgba(34, 211, 238, 0.05);
	color: var(--pd-cyan);
	font-family: var(--vp-font-family-mono);
	font-size: 0.68rem;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.prow__spec-id button {
	padding: 1px 6px;
	border: 1px solid var(--pd-line);
	border-radius: 3px;
	background: transparent;
	color: var(--pd-muted);
	font-family: var(--vp-font-family-mono);
	font-size: 0.6rem;
	text-transform: uppercase;
	cursor: pointer;
}

.prow__spec-id button:hover {
	border-color: var(--pd-cyan);
	color: var(--pd-cyan);
}

.prow__detail-actions {
	display: flex;
	flex-wrap: wrap;
	gap: 16px;
	padding: 14px 18px 18px;
}

.prow__detail-actions a {
	display: inline-flex;
	align-items: center;
	gap: 5px;
	color: var(--pd-cyan);
	font-family: var(--vp-font-family-mono);
	font-size: 0.68rem;
	letter-spacing: 0.04em;
	text-decoration: none;
}

.prow__detail-actions a:hover {
	color: var(--pd-lime);
}

.prow__detail-actions svg {
	width: 12px;
	height: 12px;
	fill: none;
	stroke: currentColor;
	stroke-width: 2;
	stroke-linecap: round;
	stroke-linejoin: round;
}

.prow__name:focus-visible,
.prow__action:focus-visible,
.prow__chevron:focus-visible,
.prow__command-copy:focus-visible,
.prow__spec-id button:focus-visible,
.prow__detail-actions a:focus-visible {
	outline: 2px solid var(--pd-cyan);
	outline-offset: 2px;
}

@keyframes prow-pulse {
	0%,
	100% {
		opacity: 1;
	}
	50% {
		opacity: 0.35;
	}
}

@media (prefers-reduced-motion: reduce) {
	.prow__dot {
		animation: none;
	}

	.prow,
	.prow__command,
	.prow__detail,
	.prow__chevron svg,
	.prow__spark-fill {
		transition: none;
	}
}

@media (max-width: 900px) {
	.prow__main {
		grid-template-columns: 38px minmax(0, 1fr) auto;
		gap: 12px;
		padding: 14px;
	}

	.prow__glyph {
		width: 38px;
		height: 38px;
		font-size: 0.72rem;
	}

	.prow__action span,
	.prow__action--link {
		display: none;
	}

	.prow__action {
		width: 32px;
		padding: 0;
	}

	.prow__command {
		max-height: 40px;
		padding: 8px 14px;
		border-top-color: var(--pd-line);
		opacity: 1;
	}

	.prow__detail-grid {
		grid-template-columns: minmax(0, 1fr);
		gap: 16px;
		padding: 16px 14px 4px;
	}

	.prow__detail-actions {
		padding: 12px 14px 16px;
	}
}

@media (max-width: 560px) {
	.prow__desc {
		-webkit-line-clamp: 3;
	}

	.prow__updated {
		display: none;
	}
}
</style>
