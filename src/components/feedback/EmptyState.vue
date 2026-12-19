<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from '@/i18n/messages';
import { useSettingsStore } from '@/stores/useSettingsStore';

const props = defineProps<{
  title?: string;
  message?: string;
  actionLabel?: string;
}>();

const emit = defineEmits<{
  action: [];
}>();

const settings = useSettingsStore();
const { t } = useI18n(() => settings.uiLang);

const displayMessage = computed(() => props.message ?? t('state.empty'));
</script>

<template>
  <section
    class="feedback-state feedback-state--empty"
    aria-live="polite"
  >
    <h2
      v-if="title"
      class="feedback-state__title"
    >
      {{ title }}
    </h2>
    <p class="feedback-state__message">
      {{ displayMessage }}
    </p>
    <div
      v-if="actionLabel"
      class="feedback-state__actions"
    >
      <button
        type="button"
        class="feedback-state__button feedback-state__button--secondary touch-target"
        @click="emit('action')"
      >
        {{ actionLabel }}
      </button>
    </div>
  </section>
</template>
