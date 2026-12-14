<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { useDisplay } from 'vuetify';
import type { ContactInput } from './ContactForm.vue';

export type Contact = ContactInput & { id: string };

const { t } = useI18n();
// A phone can't fit the columns: each contact becomes a two-line list row instead.
const { xs } = useDisplay();
defineProps<{ contacts: Contact[] }>();
const emit = defineEmits<{ edit: [contact: Contact]; delete: [contact: Contact] }>();
</script>

<template>
	<v-list v-if="xs" lines="two">
		<v-list-item
			v-for="contact in contacts"
			:key="contact.id"
			:title="`${contact.firstName} ${contact.lastName}`"
			:subtitle="contact.email"
		>
			<template #prepend>
				<v-icon
					:icon="contact.onMailingList ? 'mdi-email-check-outline' : 'mdi-email-outline'"
					:color="contact.onMailingList ? 'primary' : undefined"
					:aria-label="contact.onMailingList ? t('contacts.onMailingList') : undefined"
				/>
			</template>
			<template #append>
				<v-btn
					icon="mdi-pencil"
					size="small"
					variant="text"
					:aria-label="t('common.edit')"
					@click="emit('edit', contact)"
				/>
				<v-btn
					icon="mdi-delete"
					size="small"
					variant="text"
					:aria-label="t('common.delete')"
					@click="emit('delete', contact)"
				/>
			</template>
		</v-list-item>
	</v-list>
	<v-table v-else>
		<thead>
			<tr>
				<th>{{ t('contacts.firstName') }}</th>
				<th>{{ t('contacts.lastName') }}</th>
				<th>{{ t('auth.email') }}</th>
				<th class="text-center">{{ t('contacts.mailingList') }}</th>
				<th />
			</tr>
		</thead>
		<tbody>
			<tr v-for="contact in contacts" :key="contact.id">
				<td>{{ contact.firstName }}</td>
				<td>{{ contact.lastName }}</td>
				<td>{{ contact.email }}</td>
				<td class="text-center">
					<v-icon
						v-if="contact.onMailingList"
						icon="mdi-check"
						color="primary"
						:aria-label="t('contacts.onMailingList')"
					/>
				</td>
				<td class="text-no-wrap">
					<v-btn
						icon="mdi-pencil"
						size="small"
						variant="text"
						:aria-label="t('common.edit')"
						@click="emit('edit', contact)"
					/>
					<v-btn
						icon="mdi-delete"
						size="small"
						variant="text"
						:aria-label="t('common.delete')"
						@click="emit('delete', contact)"
					/>
				</td>
			</tr>
		</tbody>
	</v-table>
</template>
