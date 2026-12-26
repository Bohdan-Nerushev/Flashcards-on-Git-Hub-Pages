<script setup lang="ts">
import { ref } from 'vue';
import AppHeader from './AppHeader.vue';
import SettingsModal from '@/components/settings/SettingsModal.vue';

const isSettingsOpen = ref(false);

function handleOpenSettings(): void {
  isSettingsOpen.value = true;
}

function handleCloseSettings(): void {
  isSettingsOpen.value = false;
}
</script>

<template>
  <div class="app-shell">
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
</style>
