<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { emptyContact, type Contact, type ContactInput } from './types';
import ContactFields from './ContactFields.vue';
import { useUnsavedChanges } from '../../composables/useUnsavedChanges';

/** Adds a contact (`contact` null) or edits one. The parent saves and closes it. */
const props = defineProps<{ contact: Contact | null; saving: boolean; error: string | null }>();
const open = defineModel<boolean>({ required: true });
const emit = defineEmits<{ save: [id: string | null, input: ContactInput] }>();

const { t } = useI18n();

const form = ref<ContactInput>(emptyContact());

/** What the form started from: the contact being edited, or a blank one. */
function baseline(): ContactInput {
	if (!props.contact) return emptyContact();
	const { firstName, lastName, email, onMailingList, locale } = props.contact;
	return { firstName, lastName, email, onMailingList, locale };
}

// Refill each time the dialog opens, so a cancelled one leaves nothing behind.
watch(open, (isOpen) => {
	if (isOpen) form.value = baseline();
});

// Only while open: after a successful save the parent closes it with the old props still set.
const isDirty = computed(() => {
	if (!open.value) return false;
	const start = baseline();
	return (Object.keys(start) as (keyof ContactInput)[]).some(
		(key) => form.value[key] !== start[key],
	);
});

const { confirmDiscard } = useUnsavedChanges();

// Cancel, Escape and clicking outside all come through here.
async function requestClose(): Promise<void> {
	if (await confirmDiscard(() => isDirty.value)) open.value = false;
}

defineExpose({ isDirty });

function onSubmit(): void {
	emit('save', props.contact?.id ?? null, { ...form.value });
}
</script>

<template>
	<v-dialog
		:model-value="open"
		max-width="480"
		:persistent="saving"
		@update:model-value="(value: boolean) => (value ? (open = true) : requestClose())"
	>
		<v-card :title="contact ? t('contacts.edit') : t('contacts.add')">
			<v-form @submit.prevent="onSubmit">
				<v-card-text>
					<v-alert v-if="error" type="error" density="compact" class="mb-4">{{
						error
					}}</v-alert>
					<ContactFields v-model="form" />
				</v-card-text>
				<v-card-actions>
					<v-spacer />
					<v-btn variant="outlined" :disabled="saving" @click="requestClose">{{
						t('common.cancel')
					}}</v-btn>
					<v-btn type="submit" variant="outlined" color="primary" :loading="saving">{{
						contact ? t('common.save') : t('contacts.add')
					}}</v-btn>
				</v-card-actions>
			</v-form>
		</v-card>
	</v-dialog>
</template>
