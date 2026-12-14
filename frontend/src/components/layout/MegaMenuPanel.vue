<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

export type MegaMenuItem = { to: string; title: string; description: string; icon: string };

/**
 * A desktop nav drop-down: the group's name and blurb beside a grid of page tiles. A block in
 * the group's theme color slides between tiles on hover/focus: every tile clips its own
 * `::after`, and all of them draw the same block in grid space (`--x/--y/--w/--h`, shifted
 * back by the tile's own offset `--lx/--ly`), so the gaps between tiles stay empty.
 */
const props = defineProps<{
	id: string;
	labelledBy: string;
	open: boolean;
	/** A Vuetify theme color name (`primary`, `info`, …); read from the active theme. */
	color: string;
	title: string;
	blurb: string;
	items: MegaMenuItem[];
}>();

const emit = defineEmits<{ navigate: [] }>();

const grid = ref<HTMLUListElement | null>(null);
const active = ref<number | null>(null);

function tiles(): HTMLLIElement[] {
	return grid.value ? [...grid.value.querySelectorAll<HTMLLIElement>(':scope > li')] : [];
}

function moveTo(index: number): void {
	const el = grid.value;
	const tile = tiles()[index];
	if (!el || !tile) return;

	const lit = active.value !== null;
	// First entry: jump there instead of flying in from the corner.
	if (!lit) el.classList.add('snap');
	for (const li of tiles()) {
		li.style.setProperty('--lx', `${li.offsetLeft}px`);
		li.style.setProperty('--ly', `${li.offsetTop}px`);
	}
	el.style.setProperty('--x', `${tile.offsetLeft}px`);
	el.style.setProperty('--y', `${tile.offsetTop}px`);
	el.style.setProperty('--w', `${tile.offsetWidth}px`);
	el.style.setProperty('--h', `${tile.offsetHeight}px`);
	active.value = index;
	if (!lit) {
		void el.offsetWidth; // apply the jump before transitions come back
		el.classList.remove('snap');
		el.style.setProperty('--o', '1');
	}
}

function clear(): void {
	grid.value?.style.setProperty('--o', '0');
	active.value = null;
}

function onMouseLeave(): void {
	if (!grid.value?.contains(document.activeElement)) clear();
}

function onFocusOut(event: FocusEvent): void {
	if (!grid.value?.contains(event.relatedTarget as Node | null)) clear();
}

watch(
	() => props.open,
	(open) => {
		if (!open) clear();
	},
);

// Tiles reflow when the window resizes; keep the block on its tile.
let observer: ResizeObserver | null = null;
onMounted(() => {
	observer = new ResizeObserver(() => {
		if (active.value !== null) void nextTick(() => moveTo(active.value!));
	});
	if (grid.value) observer.observe(grid.value);
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
	<div
		:id="id"
		class="mega-panel"
		:class="{ open }"
		:style="{
			'--c': `rgb(var(--v-theme-${color}))`,
			'--on': `rgb(var(--v-theme-on-${color}))`,
		}"
		role="region"
		:aria-labelledby="labelledBy"
	>
		<div>
			<div class="inner">
				<div class="intro">
					<h2>{{ title }}</h2>
					<p>{{ blurb }}</p>
				</div>
				<ul ref="grid" class="grid" @mouseleave="onMouseLeave" @focusout="onFocusOut">
					<li v-for="(item, i) in items" :key="item.to">
						<router-link
							:to="item.to"
							class="item"
							:class="{ on: active === i }"
							:tabindex="open ? 0 : -1"
							@mouseenter="moveTo(i)"
							@focus="moveTo(i)"
							@click="emit('navigate')"
						>
							<span class="ico"><v-icon :icon="item.icon" size="22" /></span>
							<span>
								<b>{{ item.title }}</b>
								<small>{{ item.description }}</small>
							</span>
						</router-link>
					</li>
				</ul>
			</div>
		</div>
	</div>
</template>

<style scoped>
.mega-panel {
	--ease: cubic-bezier(0.2, 0.8, 0.2, 1);
	--glide: cubic-bezier(0.3, 1.25, 0.4, 1);
	--tile: rgba(var(--v-theme-on-surface), 0.05);
	position: fixed;
	left: 0;
	right: 0;
	top: var(--nav-height);
	z-index: 1006;
	background: rgb(var(--v-theme-surface));
	color: rgb(var(--v-theme-on-surface));
	border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
	box-shadow: 0 24px 48px -16px rgb(0 0 0 / 0.18);
	display: grid;
	grid-template-rows: 0fr;
	visibility: hidden;
	transition:
		grid-template-rows 0.32s var(--ease),
		visibility 0s 0.32s;
}

.mega-panel.open {
	grid-template-rows: 1fr;
	visibility: visible;
	transition: grid-template-rows 0.32s var(--ease);
}

.mega-panel > div {
	overflow: hidden;
}

.inner {
	max-width: 1240px;
	margin: auto;
	padding: 24px max(3vw, 16px) 28px;
	display: grid;
	grid-template-columns: 220px minmax(0, 1fr);
	gap: 28px;
	border-top: 4px solid var(--c);
}

.intro h2 {
	margin: 0 0 6px;
	font-size: 22px;
	font-weight: 800;
	line-height: 1.1;
}

.intro p {
	margin: 0;
	font-size: 15px;
	opacity: var(--v-medium-emphasis-opacity);
}

.grid {
	list-style: none;
	margin: 0;
	padding: 0;
	display: grid;
	gap: 10px;
	grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
}

.grid li {
	position: relative;
	overflow: hidden;
	border-radius: 12px;
	background: var(--tile);
	isolation: isolate;
}

.grid li::after {
	content: '';
	position: absolute;
	left: 0;
	top: 0;
	z-index: 0;
	pointer-events: none;
	border-radius: 12px;
	background: var(--c);
	width: var(--w, 0);
	height: var(--h, 0);
	transform: translate(
		calc(var(--x, 0px) - var(--lx, 0px)),
		calc(var(--y, 0px) - var(--ly, 0px))
	);
	opacity: var(--o, 0);
	transition:
		transform 0.38s var(--glide),
		width 0.38s var(--glide),
		height 0.38s var(--glide),
		opacity 0.2s;
}

.grid.snap li::after {
	transition: opacity 0.2s;
}

.item {
	position: relative;
	z-index: 1;
	display: grid;
	grid-template-columns: 40px minmax(0, 1fr);
	gap: 12px;
	align-items: start;
	padding: 14px;
	border-radius: 12px;
	height: 100%;
	color: inherit;
	text-decoration: none;
	transition: color 0.2s;
}

.item:focus-visible {
	outline: 3px solid var(--c);
	outline-offset: 2px;
}

/* The page you're on. */
.item.router-link-exact-active {
	box-shadow: inset 0 0 0 2px var(--c);
}

.item.on {
	color: var(--on);
}

.ico {
	width: 40px;
	height: 40px;
	border-radius: 10px;
	display: grid;
	place-items: center;
	background: rgb(var(--v-theme-surface));
	color: var(--c);
	transition:
		background 0.2s,
		color 0.2s;
}

.item.on .ico {
	background: rgb(255 255 255 / 0.22);
	color: var(--on);
}

.item b {
	display: block;
	font-weight: 600;
	line-height: 1.3;
}

.item small {
	display: block;
	font-size: 14px;
	line-height: 1.4;
	margin-top: 2px;
	opacity: var(--v-medium-emphasis-opacity);
	transition: opacity 0.2s;
}

.item.on small {
	opacity: 0.85;
}

@media (prefers-reduced-motion: reduce) {
	.mega-panel,
	.mega-panel.open,
	.grid li::after {
		transition: none;
	}
}
</style>
