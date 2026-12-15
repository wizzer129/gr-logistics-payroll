<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { emptyEmployee, type Employee, type EmployeeInput } from './types';
import { useUnsavedChanges } from '../../composables/useUnsavedChanges';
import LanguageSelect from '../common/LanguageSelect.vue';

/** Adds an employee (`employee` null) or edits one. The parent saves and closes it. */
const props = defineProps<{ employee: Employee | null; saving: boolean; error: string | null }>();
const open = defineModel<boolean>({ required: true });
const emit = defineEmits<{ save: [id: string | null, input: EmployeeInput] }>();

const { t } = useI18n();

const form = reactive<EmployeeInput>(emptyEmployee());

/** What the form started from: the employee being edited, or a blank one. */
function baseline(): EmployeeInput {
	const employee = props.employee;
	if (!employee) return emptyEmployee();
	const { firstName, lastName, email, payRatePercent, locale } = employee;
	return { firstName, lastName, email: email ?? '', payRatePercent, locale };
}

// Refill each time the dialog opens, so a cancelled one leaves nothing behind.
watch(open, (isOpen) => {
	if (isOpen) Object.assign(form, baseline());
});

// Only while open: after a successful save the parent closes it with the old props still set.
const isDirty = computed(() => {
	if (!open.value) return false;
	const start = baseline();
	return (Object.keys(start) as (keyof EmployeeInput)[]).some((key) => form[key] !== start[key]);
});

const { confirmDiscard } = useUnsavedChanges();

// Cancel, Escape and clicking outside all come through here.
async function requestClose(): Promise<void> {
	if (await confirmDiscard(() => isDirty.value)) open.value = false;
}

defineExpose({ isDirty });

function onSubmit(): void {
	emit('save', props.employee?.id ?? null, { ...form });
}
</script>

<template>
	<v-dialog
		:model-value="open"
		max-width="480"
		:persistent="saving"
		@update:model-value="(value: boolean) => (value ? (open = true) : requestClose())"
	>
		<v-card :title="employee ? t('employees.edit') : t('employees.add')">
			<v-form @submit.prevent="onSubmit">
				<v-card-text>
					<v-alert v-if="error" type="error" density="compact" class="mb-4">{{
						error
					}}</v-alert>
					<v-text-field
						v-model="form.firstName"
						:label="t('employees.firstName')"
						required
					/>
					<v-text-field
						v-model="form.lastName"
						:label="t('employees.lastName')"
						required
					/>
					<v-text-field v-model="form.email" :label="t('auth.email')" type="email" />
					<!-- Only an existing employee has paychecks that keep their old rate. -->
					<v-text-field
						v-model.number="form.payRatePercent"
						:label="t('employees.payRatePercent')"
						:hint="employee ? t('employees.payRateHint') : undefined"
						:persistent-hint="Boolean(employee)"
						type="number"
						suffix="%"
						min="0"
						max="100"
						step="0.5"
					/>
					<LanguageSelect
						v-model="form.locale"
						:label="t('employees.language')"
						:hint="t('employees.languageHint')"
						persistent-hint
					/>
				</v-card-text>
				<v-card-actions>
					<v-spacer />
					<v-btn variant="outlined" :disabled="saving" @click="requestClose">{{
						t('common.cancel')
					}}</v-btn>
					<v-btn type="submit" variant="outlined" color="primary" :loading="saving">{{
						employee ? t('common.save') : t('employees.add')
					}}</v-btn>
				</v-card-actions>
			</v-form>
		</v-card>
	</v-dialog>
</template>
