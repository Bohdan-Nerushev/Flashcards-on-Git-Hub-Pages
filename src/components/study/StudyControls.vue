<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';

const props = defineProps<{
  canGoPrevious: boolean;
  isShuffled: boolean;
  isLastCard?: boolean;
}>();

const emit = defineEmits<{
  previous: [];
  next: [];
  'toggle-shuffle': [];
}>();

const settingsStore = useSettingsStore();
const { t } = useI18n(() => settingsStore.uiLang);

const shuffleLabel = computed(() =>
  props.isShuffled ? t('study.shuffleActive') : t('study.shuffle'),
);

const nextLabel = computed(() =>
  props.isLastCard ? t('study.finish') : t('study.next'),
);
</script>

<template>
  <div class="study-controls">
    <button
      type="button"
      class="study-controls__btn study-controls__btn--secondary touch-target"
      :disabled="!canGoPrevious"
      @click="emit('previous')"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M15 18l-6-6 6-6"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span>{{ t('study.previous') }}</span>
    </button>

    <button
      type="button"
      class="study-controls__btn study-controls__btn--toggle touch-target"
      :class="{ 'is-active': isShuffled }"
      :aria-pressed="isShuffled"
      @click="emit('toggle-shuffle')"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"
          stroke="currentColor"
          stroke-width="1.75"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span>{{ shuffleLabel }}</span>
    </button>

    <button
      type="button"
      class="study-controls__btn study-controls__btn--primary touch-target"
      @click="emit('next')"
    >
      <span>{{ nextLabel }}</span>
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M9 18l6-6-6-6"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.study-controls {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
}

@media (max-width: 479px) {
  .study-controls__btn--secondary {
    grid-column: 1;
    grid-row: 1;
  }

  .study-controls__btn--primary {
    grid-column: 2;
    grid-row: 1;
  }

  .study-controls__btn--toggle {
    grid-column: 1 / -1;
    grid-row: 2;
  }
}

.study-controls__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding: var(--space-2) var(--space-2);
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast),
    opacity var(--transition-fast);
}

@media (min-width: 480px) {
  .study-controls {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .study-controls__btn {
    gap: var(--space-2);
    padding: var(--space-2) var(--space-4);
    font-size: var(--text-base);
  }
}

.study-controls__btn:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.study-controls__btn--secondary {
  background-color: var(--color-surface);
  color: var(--color-text);
  border: 1px solid var(--color-border-strong);
}

.study-controls__btn--secondary:hover:not(:disabled) {
  background-color: var(--color-surface-muted);
}

.study-controls__btn--secondary:disabled {
  background-color: var(--color-surface-muted);
  opacity: 0.45;
  cursor: not-allowed;
}

.study-controls__btn--toggle {
  background-color: var(--color-surface);
  color: var(--color-text-muted);
  border: 1px solid var(--color-border-strong);
}

.study-controls__btn--toggle:hover {
  background-color: var(--color-surface-muted);
  color: var(--color-text);
}

.study-controls__btn--toggle.is-active {
  background-color: var(--color-accent-subtle);
  color: var(--color-accent);
  border-color: var(--color-accent);
  font-weight: var(--weight-semibold);
}

.study-controls__btn--primary {
  background-color: var(--color-accent);
  color: var(--color-accent-text);
  border: 1px solid var(--color-accent);
}

.study-controls__btn--primary:hover {
  background-color: var(--color-accent-hover);
  border-color: var(--color-accent-hover);
}
</style>
