import { i18n } from '../plugins/i18n';

// In production the API lives on its own origin (api.<domain>, the SPA on app.<domain> via
// Cloudflare Pages), so a bare '/api/...' would hit Pages itself. VITE_API_BASE_URL is that
// origin at build time; left empty in development so requests stay relative and go through
// the Vite dev proxy. The session cookie still rides along cross-origin: app. and api. are
// the same site (SameSite=Lax) and the backend's CORS allows credentials from CORS_ORIGIN.
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

export function apiUrl(path: string): string {
	return `${API_BASE_URL}${path}`;
}

/** The raw response, any status. A network failure (offline, DNS, CORS) throws `ApiError`. */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
	try {
		return await fetch(apiUrl(path), { ...init, credentials: 'include' });
	} catch {
		throw translatedError('NETWORK_ERROR');
	}
}

/** The 401 codes that mean the session cookie is missing or no longer valid. */
const SESSION_LOST_CODES = new Set(['NOT_AUTHENTICATED', 'SESSION_EXPIRED']);

let sessionLostHandler: (() => void) | null = null;

/**
 * Registers what to do when a request comes back 401 because the session is gone (expired
 * while the tab sat open, say): `main.ts` signs the user out and sends them to login. Kept
 * as a hook so this module doesn't import the auth store or the router.
 */
export function onSessionLost(handler: () => void): void {
	sessionLostHandler = handler;
}

/** True for the error of a request that failed because the session is gone. */
export function isSessionLost(error: unknown): boolean {
	return error instanceof ApiError && SESSION_LOST_CODES.has(error.code);
}

/**
 * Like `apiFetch`, but a non-2xx response throws `ApiError` too. A 401 for a lost session
 * also runs the `onSessionLost` handler before throwing.
 */
export async function apiRequest(path: string, init: RequestInit = {}): Promise<Response> {
	const response = await apiFetch(path, init);
	if (!response.ok) {
		const error = await apiError(response);
		if (response.status === 401 && isSessionLost(error)) sessionLostHandler?.();
		throw error;
	}
	return response;
}

/** `apiRequest` plus the parsed JSON body. */
export async function apiJson<T>(path: string, init: RequestInit = {}): Promise<T> {
	return (await apiRequest(path, init)).json();
}

/** A failed API call. `message` is translated and ends with `code` for troubleshooting. */
export class ApiError extends Error {
	constructor(
		readonly code: string,
		message: string,
	) {
		super(message);
		this.name = 'ApiError';
	}
}

/**
 * Builds the error for a non-2xx response from the backend's `{ error, code }` body.
 * `errors.<code>` is the translation; a response without a code (a proxy error page, say)
 * becomes `HTTP_<status>` with a generic message.
 */
export async function apiError(response: Response): Promise<ApiError> {
	const body = await response.json().catch(() => null);
	const code = typeof body?.code === 'string' ? body.code : `HTTP_${response.status}`;
	return translatedError(code);
}

function translatedError(code: string): ApiError {
	const { t, te } = i18n.global;
	const key = `errors.${code}`;
	return new ApiError(code, `${te(key) ? t(key) : t('errors.UNKNOWN')} [${code}]`);
}
