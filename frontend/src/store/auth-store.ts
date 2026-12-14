import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { ApiError, apiFetch, apiJson, apiRequest } from '../utils/api';
import { i18n, localeRef } from '../plugins/i18n';
import { setFamily } from '../plugins/vuetify';
import type { ThemeFamily } from '../plugins/themes';
import { useToastStore } from './toast-store';

export type Locale = 'en' | 'es';

/**
 * `locale` is the language their emails go out in; kept in step with the UI's. `theme` is
 * their color theme (Settings); light/dark stays per device.
 */
export type User = {
	id: string;
	email: string;
	role: 'admin' | 'employee';
	locale: Locale;
	theme: ThemeFamily;
};

const STORAGE_KEY = 'gr-logistics-user';

function readCachedUser(): User | null {
	const cached = localStorage.getItem(STORAGE_KEY);
	if (!cached) return null;

	try {
		return JSON.parse(cached) as User;
	} catch {
		localStorage.removeItem(STORAGE_KEY);
		return null;
	}
}

export const useAuthStore = defineStore('auth', () => {
	// Seeded from localStorage so a page refresh doesn't flash the login screen
	// while restoreSession() reconciles with the (httpOnly, more authoritative) session cookie.
	const user = ref<User | null>(readCachedUser());

	const isAuthenticated = computed(() => user.value !== null);
	const isAdmin = computed(() => user.value?.role === 'admin');

	function setUser(value: User | null): void {
		user.value = value;
		// The signed-in user's theme wins; signed out, the last one stays (login page).
		if (value?.theme) setFamily(value.theme);

		if (value) localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
		else localStorage.removeItem(STORAGE_KEY);
	}

	async function login(email: string, password: string): Promise<void> {
		setUser(
			await apiJson<User>('/api/auth/login', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email, password }),
			}),
		);
		await saveLocale(localeRef().value as Locale);
	}

	/**
	 * Saves the UI language as the user's email language (EMAIL-SPEC.md §6). Called on
	 * login, on boot and whenever they switch language, so emails follow what they use.
	 */
	async function saveLocale(locale: Locale): Promise<void> {
		if (!user.value || user.value.locale === locale) return;
		try {
			await apiRequest('/api/auth/me/locale', {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ locale }),
			});
			setUser({ ...user.value, locale });
		} catch (error) {
			useToastStore().fromError(error);
		}
	}

	/** Saves and applies the user's color theme. Throws a translated `ApiError` on failure. */
	async function saveTheme(theme: ThemeFamily): Promise<void> {
		if (!user.value) return;
		await apiRequest('/api/auth/me/theme', {
			method: 'PUT',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ theme }),
		});
		setUser({ ...user.value, theme });
	}

	/** Always logs out locally; a failed server call just leaves a session to expire. */
	async function logout(): Promise<void> {
		try {
			await apiFetch('/api/auth/logout', { method: 'POST' });
		} catch {
			// Offline: nothing to tell the server, and the user still wants out.
		} finally {
			setUser(null);
		}
	}

	/**
	 * The session is gone server-side (it expired, or was cleared): signs out locally and
	 * says why, once — several requests failing together don't stack up toasts. Navigation
	 * to login is the caller's (`main.ts`'s `onSessionLost` handler).
	 */
	function expireSession(): void {
		if (!user.value) return;
		setUser(null);
		useToastStore().warning(i18n.global.t('errors.SESSION_EXPIRED'));
	}

	/**
	 * Re-validates the cached user against the session cookie. Called on app boot, so a
	 * refresh doesn't log the user out while the cookie is still valid, and whenever the tab
	 * comes back into view, so a session that expired meanwhile signs them out right away
	 * rather than on their next action. A 401 goes through `onSessionLost`.
	 */
	async function restoreSession(): Promise<void> {
		if (!user.value) return;

		try {
			setUser(await apiJson<User>('/api/auth/me'));
			await saveLocale(localeRef().value as Locale);
		} catch (error) {
			// Offline — keep the cached user rather than bouncing to login.
			if (error instanceof ApiError && error.code === 'NETWORK_ERROR') return;
			setUser(null);
		}
	}

	return {
		user,
		isAuthenticated,
		isAdmin,
		login,
		logout,
		expireSession,
		restoreSession,
		saveLocale,
		saveTheme,
	};
});
