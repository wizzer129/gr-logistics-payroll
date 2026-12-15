export type EmployeeInput = {
	firstName: string;
	lastName: string;
	email?: string;
	payRatePercent: number;
	/** The language their emails (e.g. paystubs) go out in. */
	locale: 'en' | 'es';
};

export type Employee = EmployeeInput & { id: string };

/** A new employee's starting values: the default 42% rate, English emails. */
export function emptyEmployee(): EmployeeInput {
	return { firstName: '', lastName: '', email: '', payRatePercent: 42, locale: 'en' };
}
