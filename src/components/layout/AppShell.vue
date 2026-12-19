<script setup lang="ts">
import { nextTick, ref } from 'vue';
import AppHeader from './AppHeader.vue';
import SettingsModal from '@/components/settings/SettingsModal.vue';

const emit = defineEmits<{
  'open-settings': [];
}>();

const headerRef = ref<InstanceType<typeof AppHeader> | null>(null);
const isSettingsOpen = ref(false);

function handleOpenSettings(): void {
  isSettingsOpen.value = true;
  emit('open-settings');
}

async function handleCloseSettings(): Promise<void> {
  isSettingsOpen.value = false;
  await nextTick();
  headerRef.value?.focusSettingsTrigger();
}
</script>

<template>
  <div class="app-shell">
    <AppHeader
      ref="headerRef"
      @open-settings="handleOpenSettings"
    />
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
  flex: 1;
  padding-block: var(--space-6);
}
</style>
