<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import ContactList from '../components/contacts/ContactList.vue';
import ContactDialog from '../components/contacts/ContactDialog.vue';
import type { Contact, ContactInput } from '../components/contacts/types';
import { useConfirmStore } from '../store/confirm-store';
import { useUnsavedChanges } from '../composables/useUnsavedChanges';
import { useToastStore } from '../store/toast-store';
import { ApiError, apiJson, apiRequest } from '../utils/api';

const { t } = useI18n();
const toast = useToastStore();
const confirmDialog = useConfirmStore();
const contacts = ref<Contact[]>([]);
const dialog = ref<InstanceType<typeof ContactDialog> | null>(null);

useUnsavedChanges().guardLeave(() => Boolean(dialog.value?.isDirty));

// Matches name or address, ignoring case.
const search = ref('');
const shown = computed(() => {
	const query = search.value.trim().toLowerCase();
	if (!query) return contacts.value;
	return contacts.value.filter((contact) =>
		`${contact.firstName} ${contact.lastName} ${contact.email}`.toLowerCase().includes(query),
	);
});

async function loadContacts(): Promise<void> {
	try {
		contacts.value = await apiJson<Contact[]>('/api/contacts');
	} catch (error) {
		toast.fromError(error);
	}
}

async function onDelete(contact: Contact): Promise<void> {
	const confirmed = await confirmDialog.confirm({
		title: t('contacts.confirmDeleteTitle'),
		text: t('contacts.confirmDelete', { name: `${contact.firstName} ${contact.lastName}` }),
		confirmText: t('common.delete'),
		color: 'error',
	});
	if (!confirmed) return;

	try {
		await apiRequest(`/api/contacts/${contact.id}`, { method: 'DELETE' });
	} catch (error) {
		toast.fromError(error);
		return;
	}
	toast.success(t('contacts.deleted'));
	await loadContacts();
}

// One dialog for both: `editing` null means adding.
const dialogOpen = ref(false);
const editing = ref<Contact | null>(null);
const saving = ref(false);
const saveError = ref<string | null>(null);

function openDialog(contact: Contact | null): void {
	editing.value = contact;
	saveError.value = null;
	dialogOpen.value = true;
}

async function onSave(id: string | null, input: ContactInput): Promise<void> {
	saving.value = true;
	saveError.value = null;
	try {
		await apiRequest(id ? `/api/contacts/${id}` : '/api/contacts', {
			method: id ? 'PUT' : 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		});
		dialogOpen.value = false;
		toast.success(id ? t('contacts.updated') : t('contacts.created'));
		await loadContacts();
	} catch (error) {
		// Shown in the dialog, which stays open so what was typed isn't lost.
		if (!(error instanceof ApiError)) throw error;
		saveError.value = error.message;
	} finally {
		saving.value = false;
	}
}

onMounted(loadContacts);
</script>

<template>
	<v-container>
		<div class="d-flex align-center justify-space-between mb-4">
			<h1 class="text-h5">{{ t('nav.contacts') }}</h1>
			<v-btn
				color="primary"
				variant="elevated"
				append-icon="mdi-plus"
				@click="openDialog(null)"
				>{{ t('common.add') }}</v-btn
			>
		</div>

		<v-card>
			<!-- Nothing to search until there's a contact. -->
			<div v-if="contacts.length > 0" class="pa-4 pb-2">
				<v-text-field
					v-model="search"
					:label="t('contacts.search')"
					prepend-inner-icon="mdi-magnify"
					density="compact"
					clearable
					hide-details
					class="search"
				/>
			</div>
			<ContactList
				:contacts="shown"
				:filtered="contacts.length > 0"
				@add="openDialog(null)"
				@edit="openDialog"
				@delete="onDelete"
			/>
		</v-card>

		<ContactDialog
			ref="dialog"
			v-model="dialogOpen"
			:contact="editing"
			:saving="saving"
			:error="saveError"
			@save="onSave"
		/>
	</v-container>
</template>

<style scoped>
.search {
	max-width: 360px;
}
</style>
