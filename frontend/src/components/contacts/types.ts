export type ContactInput = {
	firstName: string;
	lastName: string;
	email: string;
	/** Picked by default when emailing pay stubs. */
	onMailingList: boolean;
	/** The language their emails go out in. */
	locale: 'en' | 'es';
};

export type Contact = ContactInput & { id: string };

export function emptyContact(): ContactInput {
	return { firstName: '', lastName: '', email: '', onMailingList: false, locale: 'en' };
}
