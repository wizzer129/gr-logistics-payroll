<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import LanguageSelect from '../common/LanguageSelect.vue';
import type { ContactInput } from './ContactForm.vue';

/** A contact's fields, shared by the add form and the edit dialog. */
const form = defineModel<ContactInput>({ required: true });

const { t } = useI18n();
</script>

<template>
	<v-text-field v-model="form.firstName" :label="t('contacts.firstName')" required />
	<v-text-field v-model="form.lastName" :label="t('contacts.lastName')" required />
	<v-text-field v-model="form.email" :label="t('auth.email')" type="email" required />
	<LanguageSelect
		v-model="form.locale"
		:label="t('contacts.language')"
		:hint="t('contacts.languageHint')"
		persistent-hint
		class="mb-2"
	/>
	<v-checkbox
		v-model="form.onMailingList"
		:label="t('contacts.onMailingList')"
		:hint="t('contacts.onMailingListHint')"
		persistent-hint
		class="mb-4"
	/>
</template>
