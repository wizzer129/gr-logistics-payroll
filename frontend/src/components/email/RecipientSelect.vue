<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useToastStore } from '../../store/toast-store';
import { apiJson } from '../../utils/api';
import {
	fromKeys,
	isEmail,
	toKeys,
	withPreselected,
	type RecipientOptions,
	type RecipientSelection,
} from '../../utils/recipients';

/**
 * Pick who an email goes to: users, employees with an email and contacts (EMAIL-SPEC.md §6),
 * and, with `allowTyped`, addresses typed in by hand (Enter, comma or space adds one). Typing
 * searches names and addresses.
 */
const selection = defineModel<RecipientSelection>({ required: true });
const props = defineProps<{
	label: string;
	usersOnly?: boolean;
	allowTyped?: boolean;
	/** Only these employees are offered (e.g. a bulk send's one employee); all if unset. */
	employeeIds?: string[];
	/** Starts this employee selected, if they can receive email (e.g. the paystub's own). */
	preselectEmployeeId?: string;
	/** Starts the contacts on the mailing list selected (emailing pay stubs). */
	preselectMailingList?: boolean;
}>();

const { t } = useI18n();
const toast = useToastStore();
const options = ref<RecipientOptions | null>(null);
const loading = ref(false);

onMounted(async () => {
	loading.value = true;
	try {
		options.value = await apiJson<RecipientOptions>('/api/email/recipient-options');
		selection.value = withPreselected(selection.value, {
			employees: employees.value,
			contacts: contacts.value,
			employeeId: props.preselectEmployeeId,
			mailingList: props.preselectMailingList,
		});
	} catch (error) {
		toast.fromError(error);
	} finally {
		loading.value = false;
	}
});

const employees = computed(() => {
	if (!options.value || props.usersOnly) return [];
	const allowed = props.employeeIds;
	return options.value.employees.filter((employee) => !allowed || allowed.includes(employee.id));
});

const contacts = computed(() => (!options.value || props.usersOnly ? [] : options.value.contacts));

const items = computed(() => {
	if (!options.value) return [];
	const users = options.value.users.map((user) => ({
		title: user.email,
		value: `user:${user.id}`,
		subtitle: t('recipients.user'),
	}));
	const employeeItems = employees.value.map((employee) => ({
		title: `${employee.firstName} ${employee.lastName}`,
		value: `employee:${employee.id}`,
		subtitle: `${t('recipients.employee')} · ${employee.email}`,
	}));
	const contactItems = contacts.value.map((contact) => ({
		title: `${contact.firstName} ${contact.lastName}`,
		value: `contact:${contact.id}`,
		subtitle: `${t(contact.onMailingList ? 'recipients.mailingList' : 'recipients.contact')} · ${contact.email}`,
	}));
	return [...users, ...employeeItems, ...contactItems];
});

// Show each item's kind (and a person's address) under its name.
const itemProps = (item: { subtitle?: string }) => ({ subtitle: item.subtitle });

// Typing matches a name or an address (the subtitle holds employees' and contacts').
const filterKeys = ['title', 'subtitle'];

const keys = computed({
	get: () => toKeys(selection.value),
	set: (value: string[]) => {
		selection.value = fromKeys(value);
	},
});

const invalidTyped = computed(() => selection.value.emails.filter((email) => !isEmail(email)));
const errorMessages = computed(() =>
	invalidTyped.value.length
		? [t('recipients.invalidEmail', { emails: invalidTyped.value.join(', ') })]
		: [],
);

defineExpose({ isValid: computed(() => invalidTyped.value.length === 0) });
</script>

<template>
	<v-combobox
		v-if="allowTyped"
		v-model="keys"
		:items="items"
		:item-props="itemProps"
		:label="label"
		:loading="loading"
		:hint="t('recipients.typeHint')"
		:error-messages="errorMessages"
		:filter-keys="filterKeys"
		:delimiters="[',', ' ', ';']"
		:return-object="false"
		persistent-hint
		multiple
		chips
		closable-chips
	/>
	<v-autocomplete
		v-else
		v-model="keys"
		:items="items"
		:item-props="itemProps"
		:filter-keys="filterKeys"
		:label="label"
		:loading="loading"
		multiple
		chips
		closable-chips
	/>
</template>
