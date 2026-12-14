<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

/**
 * The app's logo: a truck on the theme's primary color, then the name as a wordmark in Saira
 * italic (bundled, `assets/fonts`, SIL Open Font License): the first word in the text color,
 * the rest in the primary color. `large` is the login screen's size; the nav bar uses the
 * default.
 */
defineProps<{ large?: boolean }>();

const { t } = useI18n();

const words = computed(() => {
	const [first, ...rest] = t('app.title').split(' ');
	return { first, rest: rest.join(' ') };
});
</script>

<template>
	<span class="logo" :class="{ large }">
		<span class="logo-mark"
			><v-icon icon="mdi-truck-fast-outline" :size="large ? 30 : 20"
		/></span>
		<span class="wordmark">
			{{ words.first }} <span class="wordmark-rest">{{ words.rest }}</span>
		</span>
	</span>
</template>

<style>
/* Only the Latin subset: the wordmark is just the app's name. */
@font-face {
	font-family: 'Saira';
	font-style: italic;
	font-weight: 700 800;
	font-display: swap;
	src: url('../../assets/fonts/saira-italic-latin.woff2') format('woff2');
}
</style>

<style scoped>
.logo {
	display: inline-flex;
	align-items: center;
	gap: 10px;
	white-space: nowrap;
}

.wordmark {
	font-family: 'Saira', sans-serif;
	font-style: italic;
	font-weight: 800;
	font-size: 22px;
	line-height: 1;
	letter-spacing: 0.02em;
	text-transform: uppercase;
	/* Italic glyphs lean past their box; keep the last letter from being clipped. */
	padding-right: 0.1em;
}

.wordmark-rest {
	font-weight: 700;
	color: rgb(var(--v-theme-primary));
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

.logo.large {
	gap: 14px;
}

.large .wordmark {
	font-size: 32px;
}

.large .logo-mark {
	width: 52px;
	height: 52px;
	border-radius: 14px;
}
</style>
