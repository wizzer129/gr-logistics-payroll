<script setup lang="ts">
import { useI18n } from 'vue-i18n';

/** A list's "nothing here yet": what to do, and the Add button that does it. */
defineProps<{ text: string }>();
const emit = defineEmits<{ add: [] }>();

const { t } = useI18n();
</script>

<template>
	<div class="empty-state d-flex flex-column align-center justify-center text-center pa-6">
		<p class="text-body-1 text-medium-emphasis mb-4">{{ text }}</p>
		<v-btn color="primary" variant="flat" append-icon="mdi-plus" @click="emit('add')">{{
			t('common.add')
		}}</v-btn>
	</div>
</template>

<style scoped>
.empty-state {
	min-height: 280px;
}

.empty-state p {
	max-width: 46ch;
}
</style>
