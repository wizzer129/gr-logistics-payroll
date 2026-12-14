import { describe, expect, test } from 'vitest';
import {
	emptySelection,
	fromKeys,
	isEmail,
	recipientCount,
	toKeys,
	withPreselected,
} from '../src/utils/recipients';

describe('recipient keys', () => {
	test('round-trip users, employees, contacts and typed addresses through one list of keys', () => {
		const selection = {
			userIds: ['u1', 'u2'],
			employeeIds: ['e1'],
			contactIds: ['c1'],
			emails: ['office@example.org'],
		};
		const keys = toKeys(selection);
		expect(keys).toEqual([
			'user:u1',
			'user:u2',
			'employee:e1',
			'contact:c1',
			'office@example.org',
		]);
		expect(fromKeys(keys)).toEqual(selection);
		expect(recipientCount(selection)).toBe(5);
	});

	test('ignores keys of an unknown kind', () => {
		expect(fromKeys(['user:u1', 'other:x'])).toEqual({
			userIds: ['u1'],
			employeeIds: [],
			contactIds: [],
			emails: [],
		});
	});

	test('trims typed addresses', () => {
		expect(fromKeys(['  a@b.co ']).emails).toEqual(['a@b.co']);
	});
});

describe('isEmail', () => {
	test.each(['a@b.co', 'first.last+tag@example.org'])('accepts %s', (value) => {
		expect(isEmail(value)).toBe(true);
	});

	test.each(['', 'nope', 'a@b', 'a b@c.co', '@b.co'])('rejects %j', (value) => {
		expect(isEmail(value)).toBe(false);
	});
});

describe('withPreselected', () => {
	const contact = (id: string, onMailingList: boolean) => ({
		id,
		firstName: id,
		lastName: 'C',
		email: `${id}@example.com`,
		onMailingList,
	});
	const contacts = [contact('c1', true), contact('c2', false), contact('c3', true)];
	const employees = [{ id: 'e1', firstName: 'Ana', lastName: 'D', email: 'ana@example.com' }];

	test('picks the mailing list contacts', () => {
		const selection = withPreselected(emptySelection(), {
			employees,
			contacts,
			mailingList: true,
		});
		expect(selection.contactIds).toEqual(['c1', 'c3']);
		expect(selection.employeeIds).toEqual([]);
	});

	test('picks nobody from the mailing list unless asked', () => {
		expect(withPreselected(emptySelection(), { employees, contacts }).contactIds).toEqual([]);
	});

	test('adds the employee only if they can receive email, without repeating picks', () => {
		const current = { ...emptySelection(), contactIds: ['c1'], userIds: ['u1'] };
		const selection = withPreselected(current, {
			employees,
			contacts,
			employeeId: 'e1',
			mailingList: true,
		});
		expect(selection).toEqual({
			userIds: ['u1'],
			employeeIds: ['e1'],
			contactIds: ['c1', 'c3'],
			emails: [],
		});
		expect(
			withPreselected(emptySelection(), { employees, contacts, employeeId: 'gone' })
				.employeeIds,
		).toEqual([]);
	});
});
