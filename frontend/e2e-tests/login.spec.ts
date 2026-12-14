import { expect, test } from '@playwright/test';

test('shows the login form for an unauthenticated visitor', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL(/\/login(\?.*)?$/);
	await expect(page.locator('input[type="email"]')).toBeVisible();
	await expect(page.locator('input[type="password"]')).toBeVisible();
});

test('an expired session signs out to login and says so', async ({ page }) => {
	// A user cached from days ago, whose session the backend no longer knows.
	await page.addInitScript(() => {
		localStorage.setItem(
			'gr-logistics-user',
			JSON.stringify({
				id: '1',
				email: 'admin@example.com',
				role: 'admin',
				locale: 'en',
				theme: 'default',
			}),
		);
	});
	await page.route('**/api/**', (route) =>
		route.fulfill({
			status: 401,
			json: { error: 'Session expired or invalid', code: 'SESSION_EXPIRED' },
		}),
	);

	await page.goto('/employees');

	await expect(page).toHaveURL(/\/login\?redirect=(%2F|\/)employees$/);
	await expect(page.getByText('Your session expired. Please log in again.')).toBeVisible();
});
