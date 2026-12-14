import { createApp, watch } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import { vuetify } from './plugins/vuetify';
import { i18n, localeRef } from './plugins/i18n';
import { useAuthStore } from './store/auth-store';
import { onSessionLost } from './utils/api';

const app = createApp(App);

app.use(createPinia());
app.use(router);
app.use(vuetify);
app.use(i18n);

watch(
	localeRef(),
	(locale) => {
		vuetify.locale.current.value = locale;
	},
	{ immediate: true },
);

const auth = useAuthStore();

// A request that finds the session gone (it expired while the tab sat open) signs the user
// out and sends them to login, coming back to this page after they sign in again.
onSessionLost(() => {
	auth.expireSession();
	const route = router.currentRoute.value;
	if (route.meta.requiresAuth) {
		void router.replace({ name: 'login', query: { redirect: route.fullPath } });
	}
});

// Coming back to a tab left open (overnight, say) re-checks the session at once, so an
// expired one lands on login instead of failing on the next click. At most once a minute.
const SESSION_CHECK_INTERVAL_MS = 60_000;
let lastSessionCheck = Date.now();
document.addEventListener('visibilitychange', () => {
	if (document.visibilityState !== 'visible' || !auth.isAuthenticated) return;
	if (Date.now() - lastSessionCheck < SESSION_CHECK_INTERVAL_MS) return;
	lastSessionCheck = Date.now();
	void auth.restoreSession();
});

// Reconcile the locally-cached user with the session cookie before the router's
// first navigation, so a page refresh doesn't briefly/incorrectly bounce to login.
auth.restoreSession().finally(() => app.mount('#app'));
