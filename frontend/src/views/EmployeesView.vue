<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import EmployeeList from '../components/employees/EmployeeList.vue';
import EmployeeDialog from '../components/employees/EmployeeDialog.vue';
import type { Employee, EmployeeInput } from '../components/employees/types';
import { useConfirmStore } from '../store/confirm-store';
import { useUnsavedChanges } from '../composables/useUnsavedChanges';
import { useToastStore } from '../store/toast-store';
import { ApiError, apiJson, apiRequest } from '../utils/api';

const { t } = useI18n();
const toast = useToastStore();
const confirmDialog = useConfirmStore();
const employees = ref<Employee[]>([]);
const dialog = ref<InstanceType<typeof EmployeeDialog> | null>(null);

useUnsavedChanges().guardLeave(() => Boolean(dialog.value?.isDirty));

async function loadEmployees(): Promise<void> {
	try {
		employees.value = await apiJson<Employee[]>('/api/employees');
	} catch (error) {
		toast.fromError(error);
	}
}

async function onDelete(employee: Employee): Promise<void> {
	const confirmed = await confirmDialog.confirm({
		title: t('employees.confirmDeleteTitle'),
		text: t('employees.confirmDelete', {
			name: `${employee.firstName} ${employee.lastName}`,
		}),
		confirmText: t('common.delete'),
		color: 'error',
	});
	if (!confirmed) return;

	try {
		await apiRequest(`/api/employees/${employee.id}`, { method: 'DELETE' });
	} catch (error) {
		toast.fromError(error);
		return;
	}
	toast.success(t('employees.deleted'));
	await loadEmployees();
}

// One dialog for both: `editing` null means adding.
const dialogOpen = ref(false);
const editing = ref<Employee | null>(null);
const saving = ref(false);
const saveError = ref<string | null>(null);

function openDialog(employee: Employee | null): void {
	editing.value = employee;
	saveError.value = null;
	dialogOpen.value = true;
}

async function onSave(id: string | null, input: EmployeeInput): Promise<void> {
	saving.value = true;
	saveError.value = null;
	try {
		await apiRequest(id ? `/api/employees/${id}` : '/api/employees', {
			method: id ? 'PUT' : 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		});
		dialogOpen.value = false;
		toast.success(id ? t('employees.updated') : t('employees.created'));
		await loadEmployees();
	} catch (error) {
		// Shown in the dialog, which stays open so what was typed isn't lost.
		if (!(error instanceof ApiError)) throw error;
		saveError.value = error.message;
	} finally {
		saving.value = false;
	}
}

onMounted(loadEmployees);
</script>

<template>
	<v-container>
		<div class="d-flex align-center justify-space-between mb-4">
			<h1 class="text-h5">{{ t('nav.employees') }}</h1>
			<v-btn
				color="primary"
				variant="elevated"
				append-icon="mdi-plus"
				@click="openDialog(null)"
				>{{ t('common.add') }}</v-btn
			>
		</div>

		<v-card>
			<EmployeeList
				:employees="employees"
				@add="openDialog(null)"
				@edit="openDialog"
				@delete="onDelete"
			/>
		</v-card>

		<EmployeeDialog
			ref="dialog"
			v-model="dialogOpen"
			:employee="editing"
			:saving="saving"
			:error="saveError"
			@save="onSave"
		/>
	</v-container>
</template>
