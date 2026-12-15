import { expect, test } from '@playwright/test';

const user = {
	id: 'u1',
	email: 'admin@example.com',
	role: 'admin',
	locale: 'en',
	theme: 'default',
};

test('an empty list offers Add, and the dialog adds the employee', async ({ page }) => {
	// A signed-in admin, against a mocked API: no employees until one is posted.
	const employees: object[] = [];
	await page.addInitScript((cached) => {
		localStorage.setItem('gr-logistics-user', JSON.stringify(cached));
	}, user);
	await page.route('**/api/**', async (route) => {
		const request = route.request();
		if (request.url().endsWith('/api/auth/me')) return route.fulfill({ json: user });
		if (request.url().endsWith('/api/employees') && request.method() === 'POST') {
			const created = { id: 'e1', active: true, ...request.postDataJSON() };
			employees.push(created);
			return route.fulfill({ status: 201, json: created });
		}
		if (request.url().endsWith('/api/employees')) return route.fulfill({ json: employees });
		return route.fulfill({ json: [] });
	});

	await page.goto('/employees');
	const emptyState = page.locator('.empty-state');
	await expect(emptyState).toContainText('No employees yet');

	await emptyState.getByRole('button', { name: 'Add' }).click();
	const dialog = page.getByRole('dialog');
	await expect(dialog).toContainText('Add Employee');
	await dialog.getByLabel('First Name').fill('Ana');
	await dialog.getByLabel('Last Name').fill('Diaz');
	await dialog.getByRole('button', { name: 'Add Employee' }).click();

	await expect(dialog).toBeHidden();
	await expect(page.getByRole('cell', { name: 'Ana' })).toBeVisible();
	await expect(emptyState).toBeHidden();
	expect(employees).toMatchObject([{ firstName: 'Ana', lastName: 'Diaz', payRatePercent: 42 }]);
});
