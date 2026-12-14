<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { formatCurrency } from '../../utils/currency';
import { formatMonthDay } from '../../utils/week';
import PaycheckRowActions from './PaycheckRowActions.vue';
import { canEmail, toggleId, type PaycheckLogRow } from './types';

/**
 * Payroll History on a phone: the table's rows as stacked list items, with only the payday
 * (the week range is in the edit dialog). Same selection and events as the table.
 */
defineProps<{ rows: PaycheckLogRow[] }>();
const selectedIds = defineModel<string[]>('selectedIds', { required: true });
const emit = defineEmits<{
	edit: [log: PaycheckLogRow];
	email: [log: PaycheckLogRow];
	delete: [log: PaycheckLogRow];
}>();

const { t, locale } = useI18n();
</script>

<template>
	<v-list class="rounded" lines="two">
		<v-list-item v-for="log in rows" :key="log.id">
			<template #prepend>
				<!-- Drafts can't be emailed, so they have no checkbox; the space keeps names lined up. -->
				<v-checkbox-btn
					v-if="canEmail(log)"
					:model-value="selectedIds.includes(log.id)"
					:aria-label="t('payments.select')"
					class="mr-2"
					@update:model-value="selectedIds = toggleId(selectedIds, log.id)"
				/>
				<div v-else class="checkbox-space mr-2" />
			</template>
			<v-list-item-title>{{ log.firstName }} {{ log.lastName }}</v-list-item-title>
			<v-list-item-subtitle>
				{{ t('payment.payday') }} {{ formatMonthDay(log.payday, locale) }}
			</v-list-item-subtitle>
			<div class="d-flex align-center ga-2 mt-1">
				<strong>{{ formatCurrency(log.employeeCut) }}</strong>
				<span class="text-body-2 text-medium-emphasis">{{
					t(`payment.statuses.${log.status}`)
				}}</span>
				<v-chip
					v-if="log.kind === 'lump_sum'"
					size="x-small"
					variant="outlined"
					color="primary"
					>{{ t('payment.lumpSum') }}</v-chip
				>
			</div>
			<!-- Why this row has no checkbox. -->
			<div v-if="!canEmail(log)" class="text-caption text-error mt-1">
				{{ t('payments.draftHint') }}
			</div>
			<template #append>
				<PaycheckRowActions
					:log="log"
					vertical
					@edit="emit('edit', log)"
					@email="emit('email', log)"
					@delete="emit('delete', log)"
				/>
			</template>
		</v-list-item>
	</v-list>
</template>

<style scoped>
/* A v-checkbox-btn's width. */
.checkbox-space {
	width: 40px;
}
</style>
