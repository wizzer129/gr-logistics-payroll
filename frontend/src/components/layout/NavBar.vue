<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useDisplay } from 'vuetify';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../../store/auth-store';
import { setLocale } from '../../plugins/i18n';
import ThemeToggle from './ThemeToggle.vue';
import MegaMenuPanel from './MegaMenuPanel.vue';
import LanguageSelect from '../common/LanguageSelect.vue';

const { t, locale } = useI18n();
const { mobile } = useDisplay();
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

/** The app bar's height; the desktop drop-down panels open right below it. */
const NAV_HEIGHT = 68;

type NavPage = { to: string; labelKey: string; icon: string; descriptionKey?: string };
/** `color` is a theme color name: each top item's dot, and its panel's accent. */
type NavEntry =
	| ({ kind: 'link'; color: string } & NavPage)
	| {
			kind: 'menu';
			id: string;
			labelKey: string;
			blurbKey: string;
			color: string;
			pages: NavPage[];
	  };

const navEntries: NavEntry[] = [
	{
		kind: 'link',
		to: '/',
		labelKey: 'nav.dashboard',
		icon: 'mdi-view-dashboard-outline',
		color: 'primary',
	},
	{
		kind: 'menu',
		id: 'payroll',
		labelKey: 'nav.payroll',
		blurbKey: 'nav.payrollBlurb',
		color: 'info',
		pages: [
			{
				to: '/process-payroll',
				labelKey: 'nav.processPayroll',
				descriptionKey: 'nav.processPayrollDescription',
				icon: 'mdi-cash-plus',
			},
			{
				to: '/payroll-history',
				labelKey: 'nav.payrollHistory',
				descriptionKey: 'nav.payrollHistoryDescription',
				icon: 'mdi-file-document-multiple-outline',
			},
		],
	},
	{
		kind: 'menu',
		id: 'organization',
		labelKey: 'nav.organization',
		blurbKey: 'nav.organizationBlurb',
		color: 'success',
		pages: [
			{
				to: '/contacts',
				labelKey: 'nav.contacts',
				descriptionKey: 'nav.contactsDescription',
				icon: 'mdi-card-account-mail-outline',
			},
			{
				to: '/employees',
				labelKey: 'nav.employees',
				descriptionKey: 'nav.employeesDescription',
				icon: 'mdi-account-group-outline',
			},
		],
	},
	{
		kind: 'link',
		to: '/settings',
		labelKey: 'nav.settings',
		icon: 'mdi-cog-outline',
		color: 'warning',
	},
];

const menus = computed(() =>
	navEntries
		.flatMap((entry) => (entry.kind === 'menu' ? [entry] : []))
		.map((menu) => ({
			...menu,
			items: menu.pages.map((page) => ({
				to: page.to,
				icon: page.icon,
				title: t(page.labelKey),
				description: page.descriptionKey ? t(page.descriptionKey) : '',
			})),
		})),
);

function isCurrent(entry: NavEntry): boolean {
	return entry.kind === 'link'
		? route.path === entry.to
		: entry.pages.some((page) => page.to === route.path);
}

// Desktop drawer state; on desktop the drawer is replaced by the top bar.
const drawerOpen = ref(false);

/** The open drop-down's id, if any: click to toggle, click outside or Esc to close. */
const openMenu = ref<string | null>(null);

function toggleMenu(id: string): void {
	openMenu.value = openMenu.value === id ? null : id;
}

function onKeydown(event: KeyboardEvent): void {
	if (event.key !== 'Escape' || !openMenu.value) return;
	const id = openMenu.value;
	openMenu.value = null;
	document.getElementById(`nav-top-${id}`)?.focus();
}

onMounted(() => document.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown));
watch(
	() => route.path,
	() => (openMenu.value = null),
);
watch(mobile, () => (openMenu.value = null));

const localeItems = [
	{ title: 'EN', value: 'en' },
	{ title: 'ES', value: 'es' },
];

const currentLocale = computed(() => locale.value as 'en' | 'es');

function onLocaleChange(value: string): void {
	setLocale(value as 'en' | 'es');
	auth.saveLocale(value as 'en' | 'es');
}

async function onLogout(): Promise<void> {
	// Navigate first: a view with unsaved changes can cancel this, and then nobody's logged out.
	const failure = await router.push({ name: 'login' });
	if (failure) return;
	await auth.logout();
}
</script>

<template>
	<!-- Mobile: title + menu button, the pages in a drawer. -->
	<template v-if="mobile">
		<v-app-bar elevation="0" border="b">
			<template #prepend>
				<v-app-bar-nav-icon
					:aria-label="t('nav.openMenu')"
					elevation="0"
					@click="drawerOpen = !drawerOpen"
				/>
			</template>
			<v-app-bar-title>
				<router-link to="/" class="logo">
					<span class="logo-mark"
						><v-icon icon="mdi-truck-fast-outline" size="20"
					/></span>
					{{ t('app.title') }}
				</router-link>
			</v-app-bar-title>
		</v-app-bar>

		<v-navigation-drawer v-model="drawerOpen" temporary>
			<!-- Same items as the desktop bar; a group's pages sit under its name. -->
			<nav class="drawer-nav" :aria-label="t('nav.main')">
				<template v-for="entry in navEntries" :key="entry.labelKey">
					<router-link
						v-if="entry.kind === 'link'"
						:to="entry.to"
						class="top"
						:class="{ current: isCurrent(entry) }"
						:style="{ '--c': `rgb(var(--v-theme-${entry.color}))` }"
					>
						{{ t(entry.labelKey) }}
					</router-link>
					<template v-else>
						<div
							class="group-label"
							:style="{ '--c': `rgb(var(--v-theme-${entry.color}))` }"
						>
							{{ t(entry.labelKey) }}
						</div>
						<router-link
							v-for="page in entry.pages"
							:key="page.to"
							:to="page.to"
							class="top sub"
							:class="{ current: route.path === page.to }"
							:style="{ '--c': `rgb(var(--v-theme-${entry.color}))` }"
						>
							<v-icon :icon="page.icon" size="18" class="sub-icon" />
							{{ t(page.labelKey) }}
						</router-link>
					</template>
				</template>
			</nav>

			<template #append>
				<div class="pa-4 d-flex flex-column ga-3">
					<div class="d-flex align-center ga-2">
						<LanguageSelect
							:model-value="currentLocale"
							:label="t('nav.language')"
							density="compact"
							hide-details
							class="flex-grow-1"
							@update:model-value="onLocaleChange"
						/>
						<ThemeToggle />
					</div>
					<!-- Flat, not the global default: a solid button like the desktop bar's. -->
					<v-btn
						color="primary"
						variant="flat"
						block
						size="large"
						rounded="lg"
						prepend-icon="mdi-logout"
						class="drawer-logout"
						@click="onLogout"
						>{{ t('auth.logout') }}</v-btn
					>
				</div>
			</template>
		</v-navigation-drawer>
	</template>

	<!-- Desktop: one bar across the top; grouped pages open a panel below it. -->
	<template v-else>
		<v-app-bar :height="NAV_HEIGHT" elevation="0" border="b" class="desktop-bar">
			<div class="bar">
				<router-link to="/" class="logo">
					<span class="logo-mark"
						><v-icon icon="mdi-truck-fast-outline" size="20"
					/></span>
					{{ t('app.title') }}
				</router-link>

				<nav class="top-nav" :aria-label="t('nav.main')">
					<template v-for="entry in navEntries" :key="entry.labelKey">
						<router-link
							v-if="entry.kind === 'link'"
							:to="entry.to"
							class="top"
							:class="{ current: isCurrent(entry) }"
							:style="{ '--c': `rgb(var(--v-theme-${entry.color}))` }"
						>
							{{ t(entry.labelKey) }}
						</router-link>
						<button
							v-else
							:id="`nav-top-${entry.id}`"
							type="button"
							class="top"
							:class="{ current: isCurrent(entry) }"
							:style="{ '--c': `rgb(var(--v-theme-${entry.color}))` }"
							:aria-expanded="openMenu === entry.id"
							:aria-controls="`nav-panel-${entry.id}`"
							@click="toggleMenu(entry.id)"
						>
							{{ t(entry.labelKey) }}
							<v-icon icon="mdi-chevron-down" size="16" class="chevron" />
						</button>
					</template>
				</nav>

				<div class="actions">
					<v-select
						:model-value="locale"
						:items="localeItems"
						density="compact"
						hide-details
						class="locale-select"
						variant="plain"
						:aria-label="t('nav.language')"
						@update:model-value="onLocaleChange"
					/>
					<ThemeToggle />
					<button type="button" class="cta" @click="onLogout">
						{{ t('auth.logout') }}
					</button>
				</div>
			</div>
		</v-app-bar>

		<MegaMenuPanel
			v-for="menu in menus"
			:id="`nav-panel-${menu.id}`"
			:key="menu.id"
			:labelled-by="`nav-top-${menu.id}`"
			:open="openMenu === menu.id"
			:color="menu.color"
			:title="t(menu.labelKey)"
			:blurb="t(menu.blurbKey)"
			:items="menu.items"
			:style="{ '--nav-height': `${NAV_HEIGHT}px` }"
			@navigate="openMenu = null"
		/>
		<div
			class="scrim"
			:class="{ on: openMenu }"
			:style="{ '--nav-height': `${NAV_HEIGHT}px` }"
			@click="openMenu = null"
		/>
	</template>
</template>

<style scoped>
.desktop-bar :deep(.v-toolbar__content) {
	padding: 0;
}

.bar {
	width: 100%;
	max-width: 1240px;
	margin: auto;
	display: flex;
	align-items: center;
	gap: 24px;
	padding: 0 max(3vw, 16px);
}

.logo {
	display: flex;
	align-items: center;
	gap: 10px;
	font-weight: 800;
	font-size: 20px;
	letter-spacing: -0.01em;
	color: inherit;
	text-decoration: none;
	white-space: nowrap;
}

.logo-mark {
	width: 32px;
	height: 32px;
	border-radius: 9px;
	display: grid;
	place-items: center;
	background: rgb(var(--v-theme-primary));
	color: rgb(var(--v-theme-on-primary));
}

.top-nav {
	display: flex;
	gap: 4px;
	flex: 1;
}

.top {
	border: 0;
	background: none;
	padding: 0 14px;
	height: 44px;
	border-radius: 8px;
	font: inherit;
	font-weight: 600;
	color: inherit;
	text-decoration: none;
	cursor: pointer;
	display: flex;
	align-items: center;
	gap: 6px;
	white-space: nowrap;
}

/* Each item's colored dot. */
.top::before {
	content: '';
	width: 9px;
	height: 9px;
	border-radius: 50%;
	background: var(--c);
}

.top:hover,
.top.current,
.top[aria-expanded='true'] {
	background: rgba(var(--v-theme-on-surface), 0.06);
}

.top .chevron {
	transition: rotate 0.25s;
}

.top[aria-expanded='true'] .chevron {
	rotate: 180deg;
}

.top:focus-visible,
.cta:focus-visible {
	outline: 3px solid var(--c, rgb(var(--v-theme-primary)));
	outline-offset: 2px;
}

.drawer-nav {
	display: flex;
	flex-direction: column;
	gap: 2px;
	padding: 12px;
}

/* A group's name: a small heading over its pages, with the group's dot. */
.group-label {
	display: flex;
	align-items: center;
	gap: 6px;
	padding: 14px 14px 4px;
	font-size: 12px;
	font-weight: 600;
	letter-spacing: 0.04em;
	text-transform: uppercase;
	opacity: var(--v-medium-emphasis-opacity);
}

.group-label::before {
	content: '';
	width: 9px;
	height: 9px;
	border-radius: 50%;
	background: var(--c);
}

/* A group's pages: their icon in the group's color in place of the dot. */
.top.sub {
	padding-left: 24px;
	gap: 10px;
}

.top.sub::before {
	display: none;
}

.sub-icon {
	color: var(--c);
}

.drawer-logout {
	font-weight: 600;
	letter-spacing: normal;
	text-transform: none;
}

.actions {
	display: flex;
	align-items: center;
	gap: 4px;
	margin-left: auto;
}

.locale-select {
	width: 60px;
	flex: none;
}

.cta {
	margin-left: 8px;
	background: rgb(var(--v-theme-on-surface));
	color: rgb(var(--v-theme-surface));
	padding: 0 18px;
	height: 44px;
	border: 0;
	border-radius: 8px;
	font: inherit;
	font-weight: 600;
	cursor: pointer;
	white-space: nowrap;
}

/* Dims the page below the bar; above page drawers (Vuetify's layout z-indexes), below the panel. */
.scrim {
	position: fixed;
	inset: var(--nav-height) 0 0 0;
	z-index: 1005;
	background: rgb(0 0 0 / 0.25);
	opacity: 0;
	pointer-events: none;
	transition: opacity 0.3s;
}

.scrim.on {
	opacity: 1;
	pointer-events: auto;
}

@media (prefers-reduced-motion: reduce) {
	.scrim,
	.top .chevron {
		transition: none;
	}
}
</style>
