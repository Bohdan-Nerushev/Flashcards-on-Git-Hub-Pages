<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';

const props = defineProps<{
  title?: string;
  message?: string;
  retryLabel?: string;
  backLabel?: string;
  showBack?: boolean;
}>();

const emit = defineEmits<{
  retry: [];
  back: [];
}>();

const settings = useSettingsStore();
const { t } = useI18n(() => settings.uiLang);

const displayTitle = computed(() => props.title ?? t('state.errorTitle'));
const displayMessage = computed(() => props.message ?? t('state.errorGeneric'));
const displayRetryLabel = computed(() => props.retryLabel ?? t('state.retry'));
const hasBackAction = computed(() => Boolean(props.showBack || props.backLabel));
const displayBackLabel = computed(() => props.backLabel || t('study.back'));
</script>

<template>
  <section
    class="feedback-state feedback-state--error"
    role="alert"
  >
    <h2 class="feedback-state__title">
      {{ displayTitle }}
    </h2>
    <p class="feedback-state__message">
      {{ displayMessage }}
    </p>
    <div class="feedback-state__actions">
      <button
        type="button"
        class="feedback-state__button feedback-state__button--primary touch-target"
        @click="emit('retry')"
      >
        {{ displayRetryLabel }}
      </button>
      <button
        v-if="hasBackAction"
        type="button"
        class="feedback-state__button feedback-state__button--secondary touch-target"
        @click="emit('back')"
      >
        {{ displayBackLabel }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.feedback-state--error {
  border-color: var(--color-danger);
}

.feedback-state--error .feedback-state__title {
  color: var(--color-danger);
}
</style>
