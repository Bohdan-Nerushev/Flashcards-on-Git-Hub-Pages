<script setup lang="ts">
import { computed, provide, ref } from 'vue';
import { useRoute } from 'vue-router';
import AppHeader from './AppHeader.vue';
import SettingsModal from '@/components/settings/SettingsModal.vue';

const route = useRoute();
const isStudyRoute = computed(() => route.name === 'study');
const isSettingsOpen = ref(false);

function handleOpenSettings(): void {
  isSettingsOpen.value = true;
}

provide('openSettings', handleOpenSettings);

function handleCloseSettings(): void {
  isSettingsOpen.value = false;
}
</script>

<template>
  <div
    class="app-shell"
    :class="{ 'app-shell--study': isStudyRoute }"
  >
    <AppHeader @open-settings="handleOpenSettings" />
    <main class="app-shell__main container">
      <slot />
    </main>
    <SettingsModal
      :open="isSettingsOpen"
      @close="handleCloseSettings"
    />
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: var(--color-bg);
  color: var(--color-text);
}

.app-shell__main {
  display: flex;
  flex-direction: column;
  flex: 1;
  padding-block: var(--space-6);
}

@media (max-width: 639px) {
  .app-shell--study :deep(.app-header) {
    display: none;
  }

  .app-shell--study .app-shell__main {
    padding: 0;
  }
}
</style>
