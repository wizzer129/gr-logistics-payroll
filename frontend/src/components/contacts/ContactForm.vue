<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import ContactFields from './ContactFields.vue';

export type ContactInput = {
	firstName: string;
	lastName: string;
	email: string;
	/** Picked by default when emailing pay stubs. */
	onMailingList: boolean;
	/** The language their emails go out in. */
	locale: 'en' | 'es';
};

const { t } = useI18n();
const emit = defineEmits<{ save: [contact: ContactInput] }>();

const EMPTY: ContactInput = {
	firstName: '',
	lastName: '',
	email: '',
	onMailingList: false,
	locale: 'en',
};

const form = ref<ContactInput>({ ...EMPTY });

const isDirty = computed(() =>
	(Object.keys(EMPTY) as (keyof ContactInput)[]).some((key) => form.value[key] !== EMPTY[key]),
);

function onSubmit(): void {
	emit('save', { ...form.value });
}

/** Called by the parent once the save succeeded, so a failed save keeps what was typed. */
function reset(): void {
	form.value = { ...EMPTY };
}

defineExpose({ reset, isDirty });
</script>

<template>
	<v-form @submit.prevent="onSubmit">
		<ContactFields v-model="form" />
		<v-btn type="submit" color="primary" block>{{ t('contacts.add') }}</v-btn>
	</v-form>
</template>
