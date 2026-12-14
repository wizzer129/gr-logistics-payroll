<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Contact } from './ContactList.vue';
import type { ContactInput } from './ContactForm.vue';
import ContactFields from './ContactFields.vue';
import { useUnsavedChanges } from '../../composables/useUnsavedChanges';

const props = defineProps<{ contact: Contact | null; saving: boolean; error: string | null }>();
const open = defineModel<boolean>({ required: true });
const emit = defineEmits<{ save: [id: string, input: ContactInput] }>();

const { t } = useI18n();

const form = ref<ContactInput>({
	firstName: '',
	lastName: '',
	email: '',
	onMailingList: false,
	locale: 'en',
});

// Refill from the contact each time the dialog opens, so a cancelled edit leaves nothing behind.
watch(open, (isOpen) => {
	if (!isOpen || !props.contact) return;
	const { firstName, lastName, email, onMailingList, locale } = props.contact;
	form.value = { firstName, lastName, email, onMailingList, locale };
});

// Only while open: after a successful save the parent closes it with the old props still set.
const isDirty = computed(() => {
	const contact = props.contact;
	if (!open.value || !contact) return false;
	return (Object.keys(form.value) as (keyof ContactInput)[]).some(
		(key) => form.value[key] !== contact[key],
	);
});

const { confirmDiscard } = useUnsavedChanges();

// Cancel, Escape and clicking outside all come through here.
async function requestClose(): Promise<void> {
	if (await confirmDiscard(() => isDirty.value)) open.value = false;
}

defineExpose({ isDirty });

function onSubmit(): void {
	if (props.contact) emit('save', props.contact.id, { ...form.value });
}
</script>

<template>
	<v-dialog
		:model-value="open"
		max-width="480"
		:persistent="saving"
		@update:model-value="(value: boolean) => (value ? (open = true) : requestClose())"
	>
		<v-card :title="t('contacts.edit')">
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
						t('common.save')
					}}</v-btn>
				</v-card-actions>
			</v-form>
		</v-card>
	</v-dialog>
</template>
