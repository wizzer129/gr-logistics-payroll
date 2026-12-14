// RecipientSelect's value. Users, employees and contacts share one multi-select, so each
// item's key carries its kind: `user:<id>`, `employee:<id>` or `contact:<id>`. Addresses typed in by hand are kept as
// they are (EMAIL-SPEC.md §6).
export type RecipientSelection = {
	userIds: string[];
	employeeIds: string[];
	contactIds: string[];
	emails: string[];
};

export type RecipientOptions = {
	users: { id: string; email: string }[];
	employees: { id: string; firstName: string; lastName: string; email: string }[];
	/** `onMailingList` ones are picked by default when emailing pay stubs. */
	contacts: {
		id: string;
		firstName: string;
		lastName: string;
		email: string;
		onMailingList: boolean;
	}[];
};

export function emptySelection(): RecipientSelection {
	return { userIds: [], employeeIds: [], contactIds: [], emails: [] };
}

/** Loose on purpose (the backend validates properly): something@something.tld, no spaces. */
export function isEmail(value: string): boolean {
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function recipientCount(selection: RecipientSelection): number {
	return (
		selection.userIds.length +
		selection.employeeIds.length +
		selection.contactIds.length +
		selection.emails.length
	);
}

export function toKeys(selection: RecipientSelection): string[] {
	return [
		...selection.userIds.map((id) => `user:${id}`),
		...selection.employeeIds.map((id) => `employee:${id}`),
		...selection.contactIds.map((id) => `contact:${id}`),
		...selection.emails,
	];
}

/** Anything that isn't a `user:`/`employee:`/`contact:` key is a typed address. */
export function fromKeys(keys: string[]): RecipientSelection {
	const selection = emptySelection();
	for (const key of keys) {
		const [kind, id] = key.split(':');
		if (kind === 'user' && id) selection.userIds.push(id);
		else if (kind === 'employee' && id) selection.employeeIds.push(id);
		else if (kind === 'contact' && id) selection.contactIds.push(id);
		else if (!key.includes(':')) selection.emails.push(key.trim());
	}
	return selection;
}

/**
 * Adds who starts selected, if not picked already: `employeeId` if they're among `employees`
 * (can receive email), and with `mailingList`, every contact on the mailing list.
 */
export function withPreselected(
	current: RecipientSelection,
	preselect: {
		employees: RecipientOptions['employees'];
		contacts: RecipientOptions['contacts'];
		employeeId?: string;
		mailingList?: boolean;
	},
): RecipientSelection {
	const { employees, contacts, employeeId, mailingList } = preselect;
	const employeeIds = [...current.employeeIds];
	if (employeeId && employees.some((employee) => employee.id === employeeId)) {
		if (!employeeIds.includes(employeeId)) employeeIds.push(employeeId);
	}
	const contactIds = [...current.contactIds];
	if (mailingList) {
		for (const contact of contacts) {
			if (contact.onMailingList && !contactIds.includes(contact.id))
				contactIds.push(contact.id);
		}
	}
	return { ...current, employeeIds, contactIds };
}
