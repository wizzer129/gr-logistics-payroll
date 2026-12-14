<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import ContactForm, { type ContactInput } from '../components/contacts/ContactForm.vue';
import ContactList, { type Contact } from '../components/contacts/ContactList.vue';
import ContactEditDialog from '../components/contacts/ContactEditDialog.vue';
import { useConfirmStore } from '../store/confirm-store';
import { useUnsavedChanges } from '../composables/useUnsavedChanges';
import { useToastStore } from '../store/toast-store';
import { ApiError, apiJson, apiRequest } from '../utils/api';

const { t } = useI18n();
const toast = useToastStore();
const confirmDialog = useConfirmStore();
const contacts = ref<Contact[]>([]);
const form = ref<InstanceType<typeof ContactForm> | null>(null);
const editDialog = ref<InstanceType<typeof ContactEditDialog> | null>(null);

useUnsavedChanges().guardLeave(
	() => Boolean(form.value?.isDirty) || Boolean(editDialog.value?.isDirty),
);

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

async function onSave(input: ContactInput): Promise<void> {
	try {
		await apiRequest('/api/contacts', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		});
	} catch (error) {
		toast.fromError(error);
		return;
	}
	form.value?.reset();
	toast.success(t('contacts.created'));
	await loadContacts();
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

const editOpen = ref(false);
const editing = ref<Contact | null>(null);
const editSaving = ref(false);
const editError = ref<string | null>(null);

function onEdit(contact: Contact): void {
	editing.value = contact;
	editError.value = null;
	editOpen.value = true;
}

async function onEditSave(id: string, input: ContactInput): Promise<void> {
	editSaving.value = true;
	editError.value = null;
	try {
		await apiRequest(`/api/contacts/${id}`, {
			method: 'PUT',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		});
		editOpen.value = false;
		toast.success(t('contacts.updated'));
		await loadContacts();
	} catch (error) {
		// Shown in the dialog, which stays open so the edit isn't lost.
		if (!(error instanceof ApiError)) throw error;
		editError.value = error.message;
	} finally {
		editSaving.value = false;
	}
}

onMounted(loadContacts);
</script>

<template>
	<v-container>
		<h1 class="text-h5 mb-4">{{ t('nav.contacts') }}</h1>

		<v-row>
			<v-col cols="12" md="4">
				<v-card :title="t('contacts.add')">
					<v-card-text>
						<ContactForm ref="form" @save="onSave" />
					</v-card-text>
				</v-card>
			</v-col>
			<v-col cols="12" md="8">
				<v-card>
					<v-card-text class="pb-0">
						<v-text-field
							v-model="search"
							:label="t('contacts.search')"
							prepend-inner-icon="mdi-magnify"
							density="compact"
							clearable
							hide-details
						/>
					</v-card-text>
					<ContactList :contacts="shown" @edit="onEdit" @delete="onDelete" />
					<v-card-text v-if="shown.length === 0" class="text-center text-medium-emphasis">
						{{ contacts.length === 0 ? t('contacts.empty') : t('contacts.noMatches') }}
					</v-card-text>
				</v-card>
			</v-col>
		</v-row>

		<ContactEditDialog
			ref="editDialog"
			v-model="editOpen"
			:contact="editing"
			:saving="editSaving"
			:error="editError"
			@save="onEditSave"
		/>
	</v-container>
</template>
