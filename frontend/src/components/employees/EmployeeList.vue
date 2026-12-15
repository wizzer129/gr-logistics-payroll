<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { useDisplay } from 'vuetify';
import type { Employee } from './types';
import EmptyState from '../common/EmptyState.vue';

const { t } = useI18n();
// A phone can't fit five columns: each employee becomes a two-line list row instead.
const { xs } = useDisplay();
defineProps<{ employees: Employee[] }>();
const emit = defineEmits<{
	add: [];
	edit: [employee: Employee];
	delete: [employee: Employee];
}>();
</script>

<template>
	<EmptyState
		v-if="xs && employees.length === 0"
		:text="t('employees.empty')"
		@add="emit('add')"
	/>
	<v-list v-else-if="xs" lines="two">
		<v-list-item
			v-for="employee in employees"
			:key="employee.id"
			:title="`${employee.firstName} ${employee.lastName}`"
			:subtitle="[employee.email, `${employee.payRatePercent}%`].filter(Boolean).join(' · ')"
		>
			<template #append>
				<v-btn
					icon="mdi-pencil"
					size="small"
					variant="text"
					:aria-label="t('common.edit')"
					@click="emit('edit', employee)"
				/>
				<v-btn
					icon="mdi-delete"
					size="small"
					variant="text"
					:aria-label="t('common.delete')"
					@click="emit('delete', employee)"
				/>
			</template>
		</v-list-item>
	</v-list>
	<v-table v-else>
		<thead>
			<tr>
				<th>{{ t('employees.firstName') }}</th>
				<th>{{ t('employees.lastName') }}</th>
				<th>{{ t('auth.email') }}</th>
				<th>{{ t('employees.payRatePercent') }}</th>
				<th />
			</tr>
		</thead>
		<tbody>
			<!-- Nothing yet: room under the headers to say what to do, and the button to do it. -->
			<tr v-if="employees.length === 0">
				<td colspan="5">
					<EmptyState :text="t('employees.empty')" @add="emit('add')" />
				</td>
			</tr>
			<tr v-for="employee in employees" :key="employee.id">
				<td>{{ employee.firstName }}</td>
				<td>{{ employee.lastName }}</td>
				<td>{{ employee.email }}</td>
				<td>{{ employee.payRatePercent }}%</td>
				<td>
					<v-btn
						icon="mdi-pencil"
						size="small"
						variant="text"
						:aria-label="t('common.edit')"
						@click="emit('edit', employee)"
					/>
					<v-btn
						icon="mdi-delete"
						size="small"
						variant="text"
						:aria-label="t('common.delete')"
						@click="emit('delete', employee)"
					/>
				</td>
			</tr>
		</tbody>
	</v-table>
</template>
