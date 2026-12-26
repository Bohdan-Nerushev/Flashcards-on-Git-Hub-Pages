<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';
import type { LangCode } from '@/types/models';

const props = defineProps<{
  sourceLang: LangCode;
  targetLang: LangCode;
}>();

const emit = defineEmits<{
  swap: [];
}>();

const settingsStore = useSettingsStore();
const { t } = useI18n(() => settingsStore.uiLang);

const sourceLabel = computed(() => props.sourceLang.toUpperCase());
const targetLabel = computed(() => props.targetLang.toUpperCase());
</script>

<template>
  <button
    type="button"
    class="direction-toggle touch-target"
    data-testid="direction-toggle"
    :aria-label="t('settings.swapLanguages')"
    :title="t('settings.swapLanguages')"
    @click="emit('swap')"
  >
    <span class="direction-toggle__pair">
      <span class="direction-toggle__lang">{{ sourceLabel }}</span>
      <span
        class="direction-toggle__arrow"
        aria-hidden="true"
      >
        →
      </span>
      <span class="direction-toggle__lang">{{ targetLabel }}</span>
    </span>
    <svg
      class="direction-toggle__icon"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 8h16M16 4l4 4-4 4M20 16H4M8 12l-4 4 4 4"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  </button>
</template>

<style scoped>
.direction-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding: var(--space-2) var(--space-4);
  background-color: var(--color-surface);
  color: var(--color-text);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-full);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  letter-spacing: 0.02em;
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

@media (min-width: 640px) {
  .direction-toggle {
    font-size: var(--text-base);
  }
}

.direction-toggle:hover {
  background-color: var(--color-surface-muted);
}

.direction-toggle:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.direction-toggle__pair {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}

.direction-toggle__arrow {
  color: var(--color-text-muted);
}

.direction-toggle__icon {
  color: var(--color-accent);
  flex-shrink: 0;
}
</style>
