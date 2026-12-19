<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';

const props = defineProps<{
  current: number;
  total: number;
}>();

const settingsStore = useSettingsStore();
const { t } = useI18n(() => settingsStore.uiLang);

const clampedCurrent = computed(() => {
  if (props.total <= 0) {
    return 0;
  }
  return Math.min(Math.max(props.current, 0), props.total);
});

const percentage = computed(() => {
  if (props.total <= 0) {
    return 0;
  }
  return Math.round((clampedCurrent.value / props.total) * 10000) / 100;
});

const progressLabel = computed(() =>
  t('study.progress', {
    current: clampedCurrent.value,
    total: props.total,
  }),
);
</script>

<template>
  <div class="progress-bar">
    <div class="progress-bar__header">
      <span class="progress-bar__text">{{ progressLabel }}</span>
    </div>
    <div
      class="progress-bar__track"
      role="progressbar"
      :aria-valuemin="1"
      :aria-valuemax="total"
      :aria-valuenow="clampedCurrent"
      :aria-valuetext="progressLabel"
    >
      <div
        class="progress-bar__fill"
        :style="{ width: `${percentage}%` }"
      />
    </div>
  </div>
</template>

<style scoped>
.progress-bar {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  width: 100%;
}

.progress-bar__header {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.progress-bar__text {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  font-variant-numeric: tabular-nums;
}

.progress-bar__track {
  width: 100%;
  height: 0.5rem;
  background-color: var(--color-surface-muted);
  border-radius: var(--radius-full);
  overflow: hidden;
  border: 1px solid var(--color-border);
}

.progress-bar__fill {
  height: 100%;
  background-color: var(--color-accent);
  border-radius: var(--radius-full);
  transition: width var(--transition-base);
}
</style>
